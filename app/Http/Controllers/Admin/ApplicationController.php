<?php

namespace App\Http\Controllers\Admin;

use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ApproveApplicationRequest;
use App\Http\Requests\Admin\RejectApplicationRequest;
use App\Http\Requests\Admin\RejectJoiningFeeRequest;
use App\Http\Requests\Admin\RequestApplicationInfoRequest;
use App\Http\Resources\MemberProfileResource;
use App\Models\JoiningFeeSubmission;
use App\Models\MemberProfile;
use App\Services\JoiningFeeService;
use App\Services\MemberDirectoryService;
use App\Services\MembershipApprovalService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ApplicationController extends Controller
{
    public function __construct(
        private MemberDirectoryService $directory,
        private MembershipApprovalService $approvals,
        private JoiningFeeService $joiningFees,
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', MembershipStatusEnum::PENDING_APPROVAL->value);

        return Inertia::render('admin/applications/index', [
            ...MemberProfileResource::page($this->directory->applications($search, $status)),
            'filters' => ['search' => $search, 'status' => $status],
        ]);
    }

    public function show(MemberProfile $application): Response
    {
        $application->load(['user', 'nextOfKin', 'familyMembers', 'joiningFeeObligation.submissions']);

        $fee = $application->joiningFeeObligation;
        $submission = $fee?->latestActiveSubmission();

        return Inertia::render('admin/applications/show', [
            'member' => MemberProfileResource::make($application)->resolve(),
            'nextMembershipNumber' => $application->membership_number ?? $this->approvals->nextMembershipNumber(),
            'joiningFee' => $fee === null ? null : [
                'id' => (string) $fee->id,
                'status' => $fee->status->value,
                'amountCents' => $fee->amount_cents,
                'rejectionReason' => $fee->rejection_reason,
                'verifiedAt' => $fee->verified_at?->toIso8601String(),
                'submission' => $submission === null ? null : [
                    'id' => (string) $submission->id,
                    'paidAt' => $submission->paid_at?->toDateString(),
                    'reference' => $submission->reference,
                    'originalName' => $submission->original_name,
                    'submittedAt' => $submission->submitted_at?->toIso8601String(),
                ],
            ],
            'canApprove' => $fee?->status === JoiningFeeStatusEnum::VERIFIED,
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

    public function verifyJoiningFee(Request $request, MemberProfile $application): RedirectResponse
    {
        $obligation = $application->joiningFeeObligation;

        if ($obligation === null || ! $this->joiningFees->verify($obligation, $request->user())) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'This membership fee cannot be verified from its current status.',
            ]);

            return back();
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Membership fee verified. You can now approve the application.',
        ]);

        return back();
    }

    public function rejectJoiningFee(RejectJoiningFeeRequest $request, MemberProfile $application): RedirectResponse
    {
        $obligation = $application->joiningFeeObligation;

        if ($obligation === null || ! $this->joiningFees->reject($obligation, $request->user(), $request->validated('reason'))) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'This membership fee cannot be rejected from its current status.',
            ]);

            return back();
        }

        Inertia::flash('toast', [
            'type' => 'info',
            'message' => 'Membership fee rejected. The member can resubmit payment confirmation.',
        ]);

        return back();
    }

    public function joiningFeeProof(MemberProfile $application, JoiningFeeSubmission $submission): StreamedResponse
    {
        abort_unless(
            $submission->joining_fee_obligation_id === $application->joiningFeeObligation?->id,
            404,
        );

        $path = $submission->proof_path;

        abort_if($path === '' || $path === null, 404);

        $disk = Storage::disk(JoiningFeeSubmission::DISK);

        abort_unless($disk->exists($path), 404);

        return $disk->download($path, $submission->original_name);
    }

    private function alreadyReviewed(): RedirectResponse
    {
        Inertia::flash('toast', [
            'type' => 'error',
            'message' => 'This application has already been reviewed.',
        ]);

        return redirect()->route('admin.applications.index');
    }
}
