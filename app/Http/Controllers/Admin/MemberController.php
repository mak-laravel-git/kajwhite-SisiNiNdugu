<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RemoveMemberRequest;
use App\Http\Requests\Admin\StoreMemberRequest;
use App\Http\Resources\MemberProfileResource;
use App\Models\MemberProfile;
use App\Services\MemberDirectoryService;
use App\Services\MemberRegistrationService;
use App\Services\MembershipEligibilityService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MemberController extends Controller
{
    public function __construct(
        private MemberDirectoryService $directory,
        private MemberRegistrationService $registration,
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');
        $state = (string) $request->query('state', 'all');

        return Inertia::render('admin/members/index', [
            ...MemberProfileResource::page($this->directory->members($search, $status, $state)),
            'filters' => ['search' => $search, 'status' => $status, 'state' => $state],
            'states' => $this->directory->stateOptions(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/members/create');
    }

    public function store(StoreMemberRequest $request): RedirectResponse
    {
        $user = $this->registration->createByAdmin($request->validated(), $request->user());
        $profile = $user->memberProfile()->firstOrFail();
        $added = $request->boolean('existing_member')
            ? "added as existing member #{$profile->membership_number}"
            : 'created as a pending applicant';

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "{$user->name} was {$added}. An activation email was sent.",
        ]);

        return redirect()->route('admin.members.show', $profile);
    }

    public function terminate(
        RemoveMemberRequest $request,
        MemberProfile $member,
        MembershipEligibilityService $eligibility,
    ): RedirectResponse {
        $terminated = $eligibility->terminate($member, $request->user(), $request->validated('reason'));

        Inertia::flash('toast', $terminated
            ? ['type' => 'info', 'message' => "{$member->user->name}'s membership was terminated."]
            : ['type' => 'error', 'message' => 'This membership cannot be terminated from its current status.']);

        return redirect()->route('admin.members.show', $member);
    }

    public function show(MemberProfile $member): Response
    {
        $member->load(['user', 'nextOfKin', 'familyMembers']);

        return Inertia::render('admin/members/show', [
            'member' => MemberProfileResource::make($member)->resolve(),
        ]);
    }
}
