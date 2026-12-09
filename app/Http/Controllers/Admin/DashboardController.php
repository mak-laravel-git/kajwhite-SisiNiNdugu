<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\MemberProfileResource;
use App\Models\MemberProfile;
use App\Services\AdminDashboardService;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(private AdminDashboardService $dashboard) {}

    public function __invoke(): Response
    {
        return Inertia::render('admin/dashboard', [
            'memberStats' => $this->dashboard->memberStats(),
            'membershipGrowth' => $this->dashboard->membershipGrowth(),
            'recentApplications' => $this->dashboard->recentApplications()
                ->map(fn (MemberProfile $profile): array => MemberProfileResource::make($profile)->resolve())
                ->values(),
            'recentActivities' => $this->dashboard->recentActivities(),
        ]);
    }
}
