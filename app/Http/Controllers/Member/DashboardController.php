<?php

namespace App\Http\Controllers\Member;

use App\Enums\MembershipStatusEnum;
use App\Http\Controllers\Controller;
use App\Http\Resources\MemberProfileResource;
use App\Services\CampaignContributionDirectoryService;
use App\Services\MembershipReapplicationService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private CampaignContributionDirectoryService $contributions,
        private MembershipReapplicationService $reapplications,
    ) {}

    public function __invoke(Request $request): Response
    {
        $profile = $request->user()->memberProfile;

        $application = $profile
            ? MemberProfileResource::make($profile->load(['user', 'nextOfKin', 'familyMembers']))->resolve()
            : null;

        // A reapplying member keeps their number, but sees it again only once approved.
        if ($profile?->membership_status === MembershipStatusEnum::PENDING_APPROVAL) {
            $application['membershipNumber'] = null;
        }

        return Inertia::render('member/dashboard', [
            'application' => $application,
            'canReapply' => $profile !== null && $this->reapplications->blockedReason($profile) === null,
            'contributionSummary' => $profile ? $this->contributions->memberSummary($profile) : null,
            'activeCampaigns' => $profile ? $this->contributions->activeCampaignsFor($profile) : [],
        ]);
    }
}
