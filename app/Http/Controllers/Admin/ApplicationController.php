<?php

namespace App\Http\Controllers\Admin;

use App\Enums\MemberStatusEnum;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ApproveApplicationRequest;
use App\Http\Requests\Admin\RejectApplicationRequest;
use App\Http\Requests\Admin\RequestApplicationInfoRequest;
use App\Http\Resources\MemberProfileResource;
use App\Models\MemberProfile;
use App\Services\MemberDirectoryService;
use App\Services\MembershipApprovalService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ApplicationController extends Controller
{
    public function __construct(
        private MemberDirectoryService $directory,
        private MembershipApprovalService $approvals,
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', MemberStatusEnum::PENDING_APPROVAL->value);

        return Inertia::render('admin/applications/index', [
            ...MemberProfileResource::page($this->directory->applications($search, $status)),
            'filters' => ['search' => $search, 'status' => $status],
        ]);
    }

    public function show(MemberProfile $application): Response
    {
        $application->load(['user', 'nextOfKin', 'familyMembers']);

        return Inertia::render('admin/applications/show', [
            'member' => MemberProfileResource::make($application)->resolve(),
            'nextMembershipNumber' => $this->approvals->nextMembershipNumber(),
        ]);
    }

    public function approve(ApproveApplicationRequest $request, MemberProfile $application): RedirectResponse
    {
        if (! $this->approvals->approve($application, $request->user(), $request->validated('notes'))) {
            return $this->alreadyReviewed();
        }

        $application->refresh()->load('user');
        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "{$application->user->name} is now member #{$application->membership_number} on probationary status.",
        ]);

        return redirect()->route('admin.applications.index');
    }

    public function reject(RejectApplicationRequest $request, MemberProfile $application): RedirectResponse
    {
        if (! $this->approvals->reject($application, $request->user(), $request->validated('notes'))) {
            return $this->alreadyReviewed();
        }

        Inertia::flash('toast', ['type' => 'info', 'message' => "{$application->user->name}'s application was rejected."]);

        return redirect()->route('admin.applications.index');
    }

    public function requestInfo(RequestApplicationInfoRequest $request, MemberProfile $application): RedirectResponse
    {
        $this->approvals->requestInfo($application, $request->user(), $request->validated('notes'));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Information request recorded.']);

        return back();
    }

    private function alreadyReviewed(): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'error', 'message' => 'This application has already been reviewed.']);

        return redirect()->route('admin.applications.index');
    }
}
