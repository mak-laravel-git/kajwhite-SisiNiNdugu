<?php

namespace App\Http\Controllers\Admin;

use App\Enums\CampaignCollectionMethodEnum;
use App\Enums\CampaignVisibilityEnum;
use App\Enums\ClaimStatusEnum;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreCampaignRequest;
use App\Http\Resources\CampaignResource;
use App\Models\Campaign;
use App\Models\Claim;
use App\Services\CampaignDirectoryService;
use App\Services\CampaignPublicationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CampaignController extends Controller
{
    public function __construct(
        private CampaignDirectoryService $directory,
        private CampaignPublicationService $publication,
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
            ],
            'defaults' => [
                'amountPerMemberCents' => Campaign::DEFAULT_AMOUNT_CENTS,
                'announcementAt' => now()->toDateString(),
                'campaignDeadlineDays' => Campaign::deadlineDays(),
                'expectedContributors' => $claim === null ? 0 : $this->publication->cohortProfiles($claim->date_of_death)->count(),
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

        $campaign = $this->publication->createDraftFromClaim($claim, $request->user(), $data);

        if ($request->boolean('publish')) {
            $campaign = $this->publication->publish($campaign, $request->user());
            Inertia::flash('toast', ['type' => 'success', 'message' => "Campaign \"{$campaign->title}\" published with {$campaign->expected_contributors} obligations."]);
        } else {
            Inertia::flash('toast', ['type' => 'success', 'message' => "Draft campaign \"{$campaign->title}\" saved."]);
        }

        return redirect()->route('admin.campaigns.show', $campaign);
    }

    public function show(Campaign $campaign): Response
    {
        $campaign->load(['claim.memberProfile.user', 'obligations.memberProfile.user']);

        return Inertia::render('admin/campaigns/show', [
            'campaign' => CampaignResource::make($campaign)->forAdmin()->resolve(),
            'obligations' => $campaign->obligations->map(fn ($obligation): array => [
                'id' => (string) $obligation->id,
                'memberName' => $obligation->memberProfile?->user?->name ?? 'Member',
                'membershipNumber' => $obligation->memberProfile?->membership_number,
                'amountDueCents' => $obligation->amount_due_cents,
                'status' => $obligation->status->value,
            ])->values()->all(),
        ]);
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
}
