<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Http\Requests\Member\UpdateMemberProfileRequest;
use App\Http\Requests\Member\VerifyMemberEmailChangeRequest;
use App\Models\MemberProfile;
use App\Services\MemberProfileService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function __construct(private MemberProfileService $profiles) {}

    public function edit(Request $request): Response
    {
        return Inertia::render('member/profile', [
            'profile' => $this->profiles->forProfile($request->user()->memberProfile),
        ]);
    }

    public function update(UpdateMemberProfileRequest $request): RedirectResponse
    {
        $result = $this->profiles->update(
            $this->profile($request),
            $request->safe()->except('avatar'),
            $request->file('avatar'),
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $result['emailChangeStarted']
                ? __('Profile saved. Enter the code sent to your new email to finish changing it.')
                : __('Profile updated.'),
        ]);

        return back();
    }

    public function verifyEmailChange(VerifyMemberEmailChangeRequest $request): RedirectResponse
    {
        $this->profiles->verifyEmailChange($request->user(), $request->validated('code'));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Email address updated.'),
        ]);

        return back();
    }

    public function resendEmailChangeCode(Request $request): RedirectResponse
    {
        $this->profiles->resendEmailChangeCode($request->user());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('A new verification code has been sent.'),
        ]);

        return back();
    }

    public function cancelEmailChange(Request $request): RedirectResponse
    {
        $this->profiles->cancelEmailChange($request->user());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Email change cancelled.'),
        ]);

        return back();
    }

    private function profile(Request $request): MemberProfile
    {
        return $request->user()->memberProfile ?? abort(404);
    }
}
