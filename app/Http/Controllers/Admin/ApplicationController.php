<?php

namespace App\Http\Controllers\Admin;

use App\Actions\Members\ApproveApplication;
use App\Enums\MemberStatusEnum;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ApproveApplicationRequest;
use App\Http\Requests\Admin\RejectApplicationRequest;
use App\Http\Requests\Admin\RequestApplicationInfoRequest;
use App\Http\Resources\MemberProfileResource;
use App\Models\AdminActivity;
use App\Models\MemberProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ApplicationController extends Controller
{
    private const PAGE_SIZE = 10;

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', MemberStatusEnum::PENDING_APPROVAL->value);

        $applications = MemberProfile::query()
            ->with(['user', 'nextOfKin', 'familyMembers'])
            ->whereIn('status', [MemberStatusEnum::PENDING_APPROVAL, MemberStatusEnum::REJECTED])
            ->when(
                in_array($status, [MemberStatusEnum::PENDING_APPROVAL->value, MemberStatusEnum::REJECTED->value], true),
                fn ($query) => $query->where('status', $status),
            )
            ->when($search !== '', function ($query) use ($search): void {
                $query->whereHas('user', function ($query) use ($search): void {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->latest('applied_at')
            ->paginate(self::PAGE_SIZE)
            ->withQueryString();

        return Inertia::render('admin/applications/index', [
            ...MemberProfileResource::page($applications),
            'filters' => ['search' => $search, 'status' => $status],
        ]);
    }

    public function show(MemberProfile $application): Response
    {
        $application->load(['user', 'nextOfKin', 'familyMembers']);

        return Inertia::render('admin/applications/show', [
            'member' => MemberProfileResource::make($application)->resolve(),
            'nextMembershipNumber' => ((int) MemberProfile::max('membership_number')) + 1,
        ]);
    }

    public function approve(
        ApproveApplicationRequest $request,
        MemberProfile $application,
        ApproveApplication $approveApplication,
    ): RedirectResponse {
        $approved = $approveApplication->handle($application, $request->user(), $request->validated('notes'));

        if (! $approved) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'This application has already been reviewed.']);

            return redirect()->route('admin.applications.index');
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
        if ($application->status !== MemberStatusEnum::PENDING_APPROVAL) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'This application has already been reviewed.']);

            return redirect()->route('admin.applications.index');
        }

        $notes = $request->validated('notes');
        $application->update([
            'status' => MemberStatusEnum::REJECTED,
            'rejected_at' => now(),
            'rejection_reason' => $notes ?: 'Application did not meet eligibility criteria at this time.',
            'admin_notes' => $notes ?: $application->admin_notes,
            'reviewed_by' => $request->user()->id,
        ]);

        AdminActivity::create([
            'admin_id' => $request->user()->id,
            'action' => 'Rejected application',
            'target' => $application->user->name,
        ]);

        Inertia::flash('toast', ['type' => 'info', 'message' => "{$application->user->name}'s application was rejected."]);

        return redirect()->route('admin.applications.index');
    }

    public function requestInfo(RequestApplicationInfoRequest $request, MemberProfile $application): RedirectResponse
    {
        $application->update([
            'admin_notes' => 'Info requested: '.$request->validated('notes'),
            'reviewed_by' => $request->user()->id,
        ]);

        AdminActivity::create([
            'admin_id' => $request->user()->id,
            'action' => 'Requested more information',
            'target' => $application->user->name,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Information request recorded.']);

        return back();
    }
}
