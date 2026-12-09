<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Http\Resources\MemberProfileResource;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $profile = $request->user()->memberProfile;

        return Inertia::render('member/dashboard', [
            'application' => $profile
                ? MemberProfileResource::make($profile->load(['user', 'nextOfKin', 'familyMembers']))->resolve()
                : null,
        ]);
    }
}
