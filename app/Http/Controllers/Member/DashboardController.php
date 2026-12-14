<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Http\Resources\MemberProfileResource;
use App\Services\CampaignContributionDirectoryService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(private CampaignContributionDirectoryService $contributions) {}

    public function __invoke(Request $request): Response
    {
        $profile = $request->user()->memberProfile;

        return Inertia::render('member/dashboard', [
            'application' => $profile
                ? MemberProfileResource::make($profile->load(['user', 'nextOfKin', 'familyMembers']))->resolve()
                : null,
            'contributionSummary' => $profile ? $this->contributions->memberSummary($profile) : null,
            'activeCampaigns' => $profile ? $this->contributions->activeCampaignsFor($profile) : [],
        ]);
    }
}
