<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Services\MembershipStatusService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MembershipController extends Controller
{
    public function __construct(private MembershipStatusService $membership) {}

    public function show(Request $request): Response
    {
        return Inertia::render('member/membership', [
            'membership' => $this->membership->forProfile($request->user()->memberProfile),
        ]);
    }
}
