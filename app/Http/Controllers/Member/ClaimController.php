<?php

namespace App\Http\Controllers\Member;

use App\Enums\ClaimRelationshipEnum;
use App\Http\Controllers\Controller;
use App\Http\Requests\Member\AnswerClaimInformationRequest;
use App\Http\Requests\Member\StoreClaimRequest;
use App\Http\Requests\Member\UpdateClaimPaymentDetailRequest;
use App\Http\Resources\ClaimResource;
use App\Models\Claim;
use App\Models\ClaimDocument;
use App\Models\MemberProfile;
use App\Services\ClaimDirectoryService;
use App\Services\ClaimPaymentDetailService;
use App\Services\ClaimSubmissionService;
use App\Services\FamilyPaymentService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ClaimController extends Controller
{
    public function __construct(
        private ClaimDirectoryService $directory,
        private ClaimSubmissionService $submissions,
        private ClaimPaymentDetailService $paymentDetails,
    ) {}

    public function index(Request $request): Response
    {
        $profile = $request->user()->memberProfile;

        return Inertia::render('member/claims/index', [
            'claims' => $profile === null
                ? []
                : $this->directory->forMember($profile)->map(fn (Claim $claim): array => ClaimResource::make($claim)->asMember()->resolve())->all(),
            'canSubmit' => $this->submissions->blockedReason($profile) === null,
        ]);
    }

    public function create(Request $request): Response
    {
        $profile = $request->user()->memberProfile;
        $reason = $this->submissions->blockedReason($profile);

        return Inertia::render('member/claims/create', [
            'canSubmit' => $reason === null,
            'blockedReason' => $reason,
            'nextOfKin' => [
                'name' => $profile?->nextOfKin?->name ?? '',
                'contactNumber' => $profile?->nextOfKin?->phone ?? '',
            ],
            'relationships' => array_map(
                fn (ClaimRelationshipEnum $relationship): array => ['value' => $relationship->value, 'label' => $relationship->label()],
                ClaimRelationshipEnum::forMembers(),
            ),
        ]);
    }

    public function store(StoreClaimRequest $request): RedirectResponse
    {
        $claim = $this->submissions->submitForMember(
            $request->user()->memberProfile ?? abort(404),
            $request->user(),
            $request->safe()->except('documents'),
            $request->file('documents', []),
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => "Claim {$claim->reference} submitted. SNN will review it shortly."]);

        return redirect()->route('member.claims.show', $claim);
    }

    public function show(Request $request, Claim $claim): Response
    {
        $this->owned($request, $claim);

        $claim->load(['memberProfile.user', 'documents', 'events.actor', 'paymentDetail']);

        return Inertia::render('member/claims/show', [
            'claim' => ClaimResource::make($claim)->asMember()->resolve(),
            'canAddInformation' => $claim->status->acceptsInformation(),
            'paymentDetail' => $claim->paymentDetail === null
                ? null
                : $this->paymentDetails->present($claim->paymentDetail, route('member.claims.payment-details.qr', $claim, false)),
            'canEditPaymentDetail' => $this->paymentDetails->canMemberEdit($claim),
            'familyPayments' => app(FamilyPaymentService::class)->listFor($claim),
        ]);
    }

    public function updatePaymentDetail(UpdateClaimPaymentDetailRequest $request, Claim $claim): RedirectResponse
    {
        $this->owned($request, $claim);

        $saved = $this->paymentDetails->updateByMember($claim, $request->safe()->except('zelleQr'), $request->file('zelleQr'));

        Inertia::flash('toast', $saved
            ? ['type' => 'success', 'message' => 'Zelle details saved. SNN will verify them.']
            : ['type' => 'error', 'message' => 'These details can no longer be changed here. Contact SNN admin.']);

        return back();
    }

    public function paymentDetailQr(Request $request, Claim $claim): StreamedResponse
    {
        $this->owned($request, $claim);

        return $this->paymentDetails->qrResponse($claim->paymentDetail);
    }

    public function information(AnswerClaimInformationRequest $request, Claim $claim): RedirectResponse
    {
        $this->owned($request, $claim);

        if (! $this->submissions->addInformation($claim, $request->user(), $request->validated('note'), $request->file('documents', []))) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'This claim is not waiting for more information.']);

            return back();
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Thank you. Your reply has been sent for review.']);

        return back();
    }

    public function document(Request $request, Claim $claim, ClaimDocument $document): StreamedResponse
    {
        $this->owned($request, $claim);

        abort_unless($document->claim_id === $claim->id, 404);

        return Storage::disk(ClaimDocument::DISK)->download($document->path, $document->original_name);
    }

    /**
     * Members only ever reach their own claims; anything else is a 404.
     */
    private function owned(Request $request, Claim $claim): MemberProfile
    {
        $profile = $request->user()->memberProfile;

        abort_unless($profile !== null && $claim->member_profile_id === $profile->id, 404);

        return $profile;
    }
}
