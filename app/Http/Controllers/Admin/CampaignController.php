<?php

namespace App\Http\Controllers\Admin;

use App\Enums\CampaignCollectionMethodEnum;
use App\Enums\CampaignStatusEnum;
use App\Enums\CampaignVisibilityEnum;
use App\Enums\ClaimStatusEnum;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreCampaignRequest;
use App\Http\Requests\Admin\UpdateCampaignRequest;
use App\Http\Resources\CampaignResource;
use App\Models\Campaign;
use App\Models\CampaignRevision;
use App\Models\Claim;
use App\Services\CampaignDirectoryService;
use App\Services\CampaignPublicationService;
use App\Services\SettingsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class CampaignController extends Controller
{
    public function __construct(
        private CampaignDirectoryService $directory,
        private CampaignPublicationService $publication,
        private SettingsService $settings,
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');

        return Inertia::render('admin/campaigns/index', [
            ...CampaignResource::page($this->directory->paginateAdmin($search, $status), admin: true),
            'filters' => ['search' => $search, 'status' => $status],
        ]);
    }

    public function create(Request $request): Response
    {
        $claim = null;
        $claimId = $request->integer('claim');

        if ($claimId > 0) {
            $claim = Claim::query()->with('memberProfile.user')->findOrFail($claimId);
            abort_unless($claim->status === ClaimStatusEnum::APPROVED, 404);
            abort_if($claim->campaign()->exists(), 404);
        }

        return Inertia::render('admin/campaigns/create', [
            'claim' => $claim === null ? null : [
                'id' => (string) $claim->id,
                'reference' => $claim->reference,
                'deceasedName' => $claim->deceased_name,
                'dateOfDeath' => $claim->date_of_death->toDateString(),
                'memberName' => $claim->memberProfile->user->name,
                'nextOfKinName' => $claim->next_of_kin_name,
                'nextOfKinContact' => $claim->next_of_kin_phone,
                'zelleStatus' => $this->zelleStatus($claim),
            ],
            'accounts' => [
                'snn' => $this->snnAccount(),
                'family' => $this->familyAccount($claim),
            ],
            'defaults' => [
                'announcementAt' => now()->toDateString(),
                'campaignDeadlineDays' => Campaign::deadlineDays(),
                'expectedContributors' => $claim === null ? 0 : $this->publication->cohortProfiles($claim->member_profile_id)->count(),
            ],
            'collectionMethods' => array_map(
                fn (CampaignCollectionMethodEnum $method): array => ['value' => $method->value, 'label' => $method->label()],
                CampaignCollectionMethodEnum::cases(),
            ),
            'visibilities' => array_map(
                fn (CampaignVisibilityEnum $visibility): array => ['value' => $visibility->value, 'label' => $visibility->label()],
                CampaignVisibilityEnum::cases(),
            ),
        ]);
    }

    public function store(StoreCampaignRequest $request): RedirectResponse
    {
        $claim = Claim::query()->findOrFail($request->integer('claimId'));
        $data = $request->safe()->except(['claimId', 'publish']);

        // Together, so a publish that fails leaves no draft with a locked goal.
        $campaign = DB::transaction(function () use ($claim, $request, $data): Campaign {
            $draft = $this->publication->createDraftFromClaim($claim, $request->user(), $data);

            return $request->boolean('publish') ? $this->publication->publish($draft, $request->user()) : $draft;
        });

        if ($request->boolean('publish')) {
            Inertia::flash('toast', ['type' => 'success', 'message' => "Campaign \"{$campaign->title}\" published with {$campaign->expected_contributors} obligations."]);
        } else {
            Inertia::flash('toast', ['type' => 'success', 'message' => "Draft campaign \"{$campaign->title}\" saved."]);
        }

        return redirect()->route('admin.campaigns.show', $campaign);
    }

    public function show(Campaign $campaign): Response
    {
        $campaign->load(['claim.memberProfile.user', 'obligations.memberProfile.user']);

        $data = CampaignResource::make($campaign)->forAdmin()->resolve();

        // A draft's share is not fixed yet, so show what publishing now would give.
        if ($campaign->status === CampaignStatusEnum::Draft && $campaign->goal_amount_cents !== null) {
            $contributors = $this->publication->cohortProfiles($campaign->claim?->member_profile_id)->count();
            $data['expectedContributors'] = $contributors;
            $data['amountPerMemberCents'] = Campaign::shareCents($campaign->goal_amount_cents, $contributors);
        }

        return Inertia::render('admin/campaigns/show', [
            'campaign' => $data,
            // Status only: the details themselves stay on the claim page.
            'zelleStatus' => $campaign->claim === null ? 'missing' : $this->zelleStatus($campaign->claim),
            'snnAccountSetUp' => $this->snnAccount() !== null,
            'obligations' => $campaign->obligations->map(fn ($obligation): array => [
                'id' => (string) $obligation->id,
                'memberName' => $obligation->memberProfile?->user?->name ?? 'Member',
                'membershipNumber' => $obligation->memberProfile?->membership_number,
                'amountDueCents' => $obligation->amount_due_cents,
                'status' => $obligation->status->value,
            ])->values()->all(),
        ]);
    }

    public function edit(Campaign $campaign): Response
    {
        abort_unless($campaign->status === CampaignStatusEnum::Published, 404);

        return Inertia::render('admin/campaigns/edit', [
            'campaign' => CampaignResource::make($campaign)->forAdmin()->resolve(),
            'history' => $campaign->revisions()->with('editor')->latest('id')->get()
                ->map(fn (CampaignRevision $revision): array => [
                    'id' => (string) $revision->id,
                    'oldAmountCents' => $revision->old_amount_cents,
                    'newAmountCents' => $revision->new_amount_cents,
                    'oldDueAt' => $revision->old_due_at?->toIso8601String(),
                    'newDueAt' => $revision->new_due_at?->toIso8601String(),
                    'reason' => $revision->reason,
                    'changedBy' => $revision->editor?->name,
                    'changedAt' => $revision->created_at->toIso8601String(),
                ])
                ->all(),
            'today' => now()->toDateString(),
        ]);
    }

    public function update(UpdateCampaignRequest $request, Campaign $campaign): RedirectResponse
    {
        $changed = $this->publication->updateDeadline(
            $campaign,
            $request->user(),
            Carbon::parse($request->validated('dueDate')),
            $request->validated('reason'),
        );

        Inertia::flash('toast', $changed
            ? ['type' => 'success', 'message' => 'Campaign updated.']
            : ['type' => 'info', 'message' => 'Nothing was changed.']);

        return redirect()->route('admin.campaigns.show', $campaign);
    }

    public function publish(Request $request, Campaign $campaign): RedirectResponse
    {
        $campaign = $this->publication->publish($campaign, $request->user());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Campaign published with {$campaign->expected_contributors} member obligations.",
        ]);

        return redirect()->route('admin.campaigns.show', $campaign);
    }

    public function close(Request $request, Campaign $campaign): RedirectResponse
    {
        $campaign = $this->publication->close($campaign, $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Campaign closed.']);

        return redirect()->route('admin.campaigns.show', $campaign);
    }

    /**
     * SNN's own receiving account, or null when none has been set up.
     *
     * @return array{recipientName: string|null, handle: string|null, bankName: string|null, hasQr: bool}|null
     */
    private function snnAccount(): ?array
    {
        $zelle = $this->settings->zelle();

        if (blank($zelle['recipientName']) && blank($zelle['handle']) && $zelle['qrPath'] === null) {
            return null;
        }

        return [
            'recipientName' => $zelle['recipientName'],
            'handle' => $zelle['handle'],
            'bankName' => $zelle['bankName'],
            'hasQr' => $zelle['qrPath'] !== null,
        ];
    }

    /**
     * The family's account on the claim, for the admin to check before publishing.
     *
     * @return array{recipientName: string, handle: string, bankName: string|null, hasQr: bool}|null
     */
    private function familyAccount(?Claim $claim): ?array
    {
        $detail = $claim?->paymentDetail;

        return $detail === null ? null : [
            'recipientName' => $detail->account_holder_name,
            'handle' => $detail->zelle_contact,
            'bankName' => $detail->bank_name,
            'hasQr' => $detail->qr_path !== null,
        ];
    }

    /**
     * @return 'missing'|'unverified'|'verified'
     */
    private function zelleStatus(Claim $claim): string
    {
        $detail = $claim->paymentDetail;

        return match (true) {
            $detail === null => 'missing',
            $detail->isVerified() => 'verified',
            default => 'unverified',
        };
    }
}
