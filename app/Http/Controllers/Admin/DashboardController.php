<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ClaimResource;
use App\Http\Resources\MemberProfileResource;
use App\Models\Claim;
use App\Models\MemberProfile;
use App\Services\AdminDashboardService;
use App\Services\ClaimDirectoryService;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private AdminDashboardService $dashboard,
        private ClaimDirectoryService $claims,
    ) {}

    public function __invoke(): Response
    {
        return Inertia::render('admin/dashboard', [
            'memberStats' => $this->dashboard->memberStats(),
            'membershipGrowth' => $this->dashboard->membershipGrowth(),
            'contributionOverview' => $this->dashboard->contributionOverview(),
            'joiningFeeStats' => $this->dashboard->joiningFeeStats(),
            'pendingJoiningFees' => $this->dashboard->pendingJoiningFees(),
            'pendingChangeRequestCount' => $this->dashboard->pendingChangeRequestCount(),
            'recentApplications' => $this->dashboard->recentApplications()
                ->map(fn (MemberProfile $profile): array => MemberProfileResource::make($profile)->resolve())
                ->values(),
            'pendingClaims' => $this->claims->pending()
                ->map(fn (Claim $claim): array => ClaimResource::make($claim)->resolve())
                ->values(),
            'pendingClaimsCount' => $this->claims->openCount(),
            'recentActivities' => $this->dashboard->recentActivities(),
        ]);
    }
}
