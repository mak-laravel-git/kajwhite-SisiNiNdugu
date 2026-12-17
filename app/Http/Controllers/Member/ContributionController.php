<?php

namespace App\Http\Controllers\Member;

use App\Enums\MembershipStatusEnum;
use App\Http\Controllers\Controller;
use App\Http\Requests\Member\SubmitCampaignContributionRequest;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use App\Services\CampaignContributionDirectoryService;
use App\Services\CampaignContributionService;
use App\Services\ClaimPaymentDetailService;
use App\Services\SettingsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ContributionController extends Controller
{
    public function __construct(
        private CampaignContributionDirectoryService $directory,
        private CampaignContributionService $contributions,
    ) {}

    public function index(Request $request): Response
    {
        $profile = $request->user()->memberProfile;

        abort_if($profile === null, 404);

        return Inertia::render('member/contributions', [
            'contributions' => $this->directory->forMember($profile),
        ]);
    }

    public function show(Request $request, CampaignObligation $obligation): Response
    {
        $this->authorizeOwn($request, $obligation);

        return Inertia::render('member/contributions/show', [
            'contribution' => $this->contributions->forObligation($obligation),
        ]);
    }

    public function zelleQr(Request $request, CampaignObligation $obligation, ClaimPaymentDetailService $paymentDetails): StreamedResponse
    {
        $this->authorizeOwn($request, $obligation);

        return $paymentDetails->qrResponse($paymentDetails->forPayer($obligation));
    }

    public function submit(SubmitCampaignContributionRequest $request, CampaignObligation $obligation): RedirectResponse
    {
        $profile = $request->user()->memberProfile;

        abort_if($profile === null, 404);
        $this->authorizeOwn($request, $obligation);

        $this->contributions->submit(
            $profile,
            $obligation,
            $request->validated('reference'),
            $request->validated('paidAt'),
            $request->file('proof'),
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Payment confirmation submitted. An administrator will verify it shortly.',
        ]);

        return back();
    }

    public function outstanding(Request $request): Response
    {
        $profile = $request->user()->memberProfile;

        abort_if($profile === null, 404);

        return Inertia::render('member/outstanding', [
            'contributions' => $this->directory->outstandingForMember($profile),
            'policy' => [
                'deadlineDays' => Campaign::deadlineDays(),
                'graceDays' => MemberProfile::suspensionGraceDays(),
                'probationDays' => MemberProfile::probationDays(),
            ],
            'suspended' => $profile->membership_status === MembershipStatusEnum::SUSPENDED,
        ]);
    }

    public function snnQr(SettingsService $settings): StreamedResponse
    {
        return $settings->zelleQrResponse();
    }

    public function paymentHistory(Request $request): Response
    {
        $profile = $request->user()->memberProfile;

        abort_if($profile === null, 404);

        return Inertia::render('member/payment-history', [
            'contributions' => $this->directory->historyForMember($profile),
        ]);
    }

    private function authorizeOwn(Request $request, CampaignObligation $obligation): void
    {
        $profile = $request->user()->memberProfile;

        abort_if($profile === null, 404);
        abort_unless((int) $obligation->member_profile_id === (int) $profile->id, 403);
    }
}
