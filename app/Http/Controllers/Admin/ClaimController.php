<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ClaimRelationshipEnum;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReviewClaimRequest;
use App\Http\Requests\Admin\StoreClaimRequest;
use App\Http\Requests\Member\UpdateClaimPaymentDetailRequest;
use App\Http\Resources\ClaimResource;
use App\Models\Claim;
use App\Models\ClaimDocument;
use App\Models\MemberProfile;
use App\Services\ClaimDirectoryService;
use App\Services\ClaimPaymentDetailService;
use App\Services\ClaimReviewService;
use App\Services\ClaimSubmissionService;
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
        private ClaimReviewService $reviews,
        private ClaimPaymentDetailService $paymentDetails,
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');

        return Inertia::render('admin/claims/index', [
            ...ClaimResource::page($this->directory->paginate($search, $status)),
            'filters' => ['search' => $search, 'status' => $status],
            'statusCounts' => $this->directory->statusCounts(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/claims/create', [
            'members' => $this->directory->claimableMembers()->map(fn (MemberProfile $profile): array => [
                'id' => (string) $profile->id,
                'fullName' => $profile->user->name,
                'membershipNumber' => $profile->membership_number,
                'membershipStatus' => $profile->membership_status->value,
                'eligibilityStatus' => $profile->eligibility_status->value,
                'nextOfKin' => [
                    'name' => $profile->nextOfKin?->name ?? '',
                    'contactNumber' => $profile->nextOfKin?->phone ?? '',
                ],
            ])->all(),
            'relationships' => array_map(
                fn (ClaimRelationshipEnum $relationship): array => ['value' => $relationship->value, 'label' => $relationship->label()],
                ClaimRelationshipEnum::cases(),
            ),
        ]);
    }

    public function store(StoreClaimRequest $request): RedirectResponse
    {
        $profile = MemberProfile::with('user')->findOrFail($request->integer('memberId'));

        $claim = $this->submissions->submitForAdmin(
            $profile,
            $request->user(),
            $request->safe()->except(['documents', 'memberId']),
            $request->file('documents', []),
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => "Claim {$claim->reference} created for {$profile->user->name}."]);

        return redirect()->route('admin.claims.show', $claim);
    }

    public function show(Claim $claim): Response
    {
        $claim->load(['memberProfile.user', 'documents', 'events.actor', 'paymentDetail']);

        return Inertia::render('admin/claims/show', [
            'claim' => [
                ...ClaimResource::make($claim)->resolve(),
                ...$this->directory->reviewFlags($claim),
            ],
            'paymentDetail' => $claim->paymentDetail === null
                ? null
                : $this->paymentDetails->present($claim->paymentDetail, route('admin.claims.payment-details.qr', $claim, false)),
        ]);
    }

    public function updatePaymentDetail(UpdateClaimPaymentDetailRequest $request, Claim $claim): RedirectResponse
    {
        $this->paymentDetails->updateByAdmin($claim, $request->user(), $request->safe()->except('zelleQr'), $request->file('zelleQr'));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Zelle details saved. Verify them so payers can see them.']);

        return back();
    }

    public function verifyPaymentDetail(Request $request, Claim $claim): RedirectResponse
    {
        $data = $request->validate(['fingerprint' => ['required', 'string']]);

        Inertia::flash('toast', $this->paymentDetails->verify($claim, $request->user(), $data['fingerprint'])
            ? ['type' => 'success', 'message' => 'Zelle details verified.']
            : ['type' => 'error', 'message' => 'The details changed or are already verified. Check them again.']);

        return back();
    }

    public function paymentDetailQr(Claim $claim): StreamedResponse
    {
        return $this->paymentDetails->qrResponse($claim->paymentDetail);
    }

    public function approve(ReviewClaimRequest $request, Claim $claim): RedirectResponse
    {
        return $this->respond(
            $this->reviews->approve($claim, $request->user(), $request->validated('notes')),
            'Claim approved.',
        );
    }

    public function reject(ReviewClaimRequest $request, Claim $claim): RedirectResponse
    {
        return $this->respond(
            $this->reviews->reject($claim, $request->user(), $request->validated('notes')),
            'Claim rejected.',
        );
    }

    public function requestInfo(ReviewClaimRequest $request, Claim $claim): RedirectResponse
    {
        return $this->respond(
            $this->reviews->requestInfo($claim, $request->user(), $request->validated('notes')),
            'Information requested from the member.',
        );
    }

    public function document(Claim $claim, ClaimDocument $document): StreamedResponse
    {
        abort_unless($document->claim_id === $claim->id, 404);

        return Storage::disk(ClaimDocument::DISK)->download($document->path, $document->original_name);
    }

    private function respond(bool $done, string $message): RedirectResponse
    {
        Inertia::flash('toast', $done
            ? ['type' => 'success', 'message' => $message]
            : ['type' => 'error', 'message' => 'This claim has already been decided or cannot move to that status.']);

        return back();
    }
}
