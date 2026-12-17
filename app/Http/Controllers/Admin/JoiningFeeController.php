<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RecordContributionPaymentRequest;
use App\Http\Requests\Admin\RejectJoiningFeeRequest;
use App\Http\Resources\JoiningFeeResource;
use App\Models\JoiningFeeObligation;
use App\Models\JoiningFeeSubmission;
use App\Services\JoiningFeeDirectoryService;
use App\Services\JoiningFeeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class JoiningFeeController extends Controller
{
    public function __construct(
        private JoiningFeeDirectoryService $directory,
        private JoiningFeeService $joiningFees,
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');

        return Inertia::render('admin/joining-fees/index', [
            ...JoiningFeeResource::page($this->directory->paginate($search, $status)),
            'filters' => ['search' => $search, 'status' => $status],
            'pendingCount' => $this->directory->pendingSubmittedCount(),
        ]);
    }

    public function show(JoiningFeeObligation $joiningFee): Response
    {
        $joiningFee->load(['memberProfile.user', 'submissions']);

        return Inertia::render('admin/joining-fees/show', [
            'joiningFee' => JoiningFeeResource::make($joiningFee)->detail(),
        ]);
    }

    public function verify(Request $request, JoiningFeeObligation $joiningFee): RedirectResponse
    {
        if (! $this->joiningFees->verify($joiningFee, $request->user())) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'This membership fee cannot be verified from its current status.',
            ]);

            return back();
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Membership fee verified.',
        ]);

        return redirect()->route('admin.joining-fees.show', $joiningFee);
    }

    public function recordPayment(RecordContributionPaymentRequest $request, JoiningFeeObligation $joiningFee): RedirectResponse
    {
        $recorded = $this->joiningFees->recordByAdmin(
            $joiningFee,
            $request->user(),
            $request->validated('reference'),
            $request->validated('paidAt'),
            $request->file('proof'),
        );

        Inertia::flash('toast', $recorded
            ? ['type' => 'success', 'message' => 'Payment recorded and verified.']
            : ['type' => 'error', 'message' => 'Nothing is owed on this fee. Refresh and check its status.']);

        return redirect()->route('admin.joining-fees.show', $joiningFee);
    }

    public function reject(RejectJoiningFeeRequest $request, JoiningFeeObligation $joiningFee): RedirectResponse
    {
        if (! $this->joiningFees->reject($joiningFee, $request->user(), $request->validated('reason'))) {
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

        return redirect()->route('admin.joining-fees.show', $joiningFee);
    }

    public function proof(JoiningFeeObligation $joiningFee, JoiningFeeSubmission $submission): StreamedResponse
    {
        abort_unless($submission->joining_fee_obligation_id === $joiningFee->id, 404);

        $path = $submission->proof_path;

        abort_if($path === '' || $path === null, 404);

        $disk = Storage::disk(JoiningFeeSubmission::DISK);

        abort_unless($disk->exists($path), 404);

        return $disk->download($path, $submission->original_name);
    }
}
