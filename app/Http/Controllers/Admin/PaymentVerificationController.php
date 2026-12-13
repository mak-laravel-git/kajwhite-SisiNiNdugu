<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RejectCampaignContributionRequest;
use App\Http\Resources\CampaignContributionResource;
use App\Models\CampaignObligation;
use App\Models\CampaignObligationSubmission;
use App\Services\CampaignContributionDirectoryService;
use App\Services\CampaignContributionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PaymentVerificationController extends Controller
{
    public function __construct(
        private CampaignContributionDirectoryService $directory,
        private CampaignContributionService $contributions,
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'submitted');

        return Inertia::render('admin/payment-verification/index', [
            ...CampaignContributionResource::page($this->directory->paginateAdmin($search, $status)),
            'filters' => ['search' => $search, 'status' => $status],
            'pendingCount' => $this->directory->pendingVerificationCount(),
        ]);
    }

    public function show(CampaignObligation $obligation): Response
    {
        $obligation->load(['campaign', 'memberProfile.user', 'submissions', 'receipt']);

        return Inertia::render('admin/payment-verification/show', [
            'contribution' => CampaignContributionResource::make($obligation)->detail(),
        ]);
    }

    public function verify(Request $request, CampaignObligation $obligation): RedirectResponse
    {
        if (! $this->contributions->verify($obligation, $request->user())) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'This contribution cannot be verified from its current status.',
            ]);

            return back();
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Contribution verified. Receipt issued.',
        ]);

        return redirect()->route('admin.payment-verification.show', $obligation);
    }

    public function reject(RejectCampaignContributionRequest $request, CampaignObligation $obligation): RedirectResponse
    {
        if (! $this->contributions->reject($obligation, $request->user(), $request->validated('reason'))) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'This contribution cannot be rejected from its current status.',
            ]);

            return back();
        }

        Inertia::flash('toast', [
            'type' => 'info',
            'message' => 'Contribution rejected. The member can resubmit payment confirmation.',
        ]);

        return redirect()->route('admin.payment-verification.show', $obligation);
    }

    public function proof(CampaignObligation $obligation, CampaignObligationSubmission $submission): StreamedResponse
    {
        abort_unless($submission->campaign_obligation_id === $obligation->id, 404);

        $path = $submission->proof_path;

        abort_if($path === '' || $path === null, 404);

        $disk = Storage::disk(CampaignObligationSubmission::DISK);

        abort_unless($disk->exists($path), 404);

        return $disk->download($path, $submission->original_name);
    }
}
