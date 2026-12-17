<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Http\Requests\Member\RejectFamilyPaymentRequest;
use App\Models\CampaignObligation;
use App\Models\CampaignObligationSubmission;
use App\Models\Claim;
use App\Services\CampaignContributionService;
use App\Services\FamilyPaymentService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Payments made to a member's family, reviewed by that member.
 */
class FamilyPaymentController extends Controller
{
    public function __construct(
        private FamilyPaymentService $familyPayments,
        private CampaignContributionService $contributions,
    ) {}

    public function show(Request $request, Claim $claim, CampaignObligation $obligation): Response
    {
        $this->familyPayments->authorize($request->user(), $claim, $obligation);

        return Inertia::render('member/claims/payment', [
            'payment' => $this->familyPayments->present($claim, $obligation),
        ]);
    }

    public function verify(Request $request, Claim $claim, CampaignObligation $obligation): RedirectResponse
    {
        $this->familyPayments->authorize($request->user(), $claim, $obligation);
        $submissionId = (int) $request->validate(['submissionId' => ['required', 'integer']])['submissionId'];

        $verified = $this->contributions->verifyByFamily($obligation, $request->user(), $submissionId);

        Inertia::flash('toast', $verified
            ? ['type' => 'success', 'message' => 'Payment verified. The member has been sent a receipt.']
            : ['type' => 'error', 'message' => 'This payment changed. Check it again.']);

        return back();
    }

    public function reject(RejectFamilyPaymentRequest $request, Claim $claim, CampaignObligation $obligation): RedirectResponse
    {
        $this->familyPayments->authorize($request->user(), $claim, $obligation);

        $rejected = $this->contributions->rejectByFamily(
            $obligation,
            $request->user(),
            $request->validated('reason'),
            $request->integer('submissionId'),
        );

        Inertia::flash('toast', $rejected
            ? ['type' => 'info', 'message' => 'Payment rejected. The member can submit it again.']
            : ['type' => 'error', 'message' => 'This payment changed. Check it again.']);

        return back();
    }

    public function proof(Request $request, Claim $claim, CampaignObligation $obligation, CampaignObligationSubmission $submission): StreamedResponse
    {
        $this->familyPayments->authorize($request->user(), $claim, $obligation);

        abort_unless($submission->id === $obligation->latestActiveSubmission()?->id, 404);

        $disk = Storage::disk(CampaignObligationSubmission::DISK);

        abort_unless(filled($submission->proof_path) && $disk->exists($submission->proof_path), 404);

        return $disk->download($submission->proof_path, $submission->original_name);
    }
}
