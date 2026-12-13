<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\CampaignContributionResource;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Services\CampaignContributionDirectoryService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ContributionController extends Controller
{
    public function __construct(private CampaignContributionDirectoryService $directory) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');

        $paginator = $this->directory->paginateAdmin($search, $status);

        return Inertia::render('admin/contributions/index', [
            ...CampaignContributionResource::page($paginator),
            'filters' => ['search' => $search, 'status' => $status],
            'pendingCount' => $this->directory->pendingVerificationCount(),
            'stats' => [
                'total' => $paginator->total(),
                'pending' => $this->directory->pendingVerificationCount(),
            ],
        ]);
    }

    public function show(CampaignObligation $obligation): Response
    {
        $obligation->load(['campaign', 'memberProfile.user', 'submissions', 'receipt']);

        return Inertia::render('admin/contributions/show', [
            'contribution' => CampaignContributionResource::make($obligation)->detail(),
        ]);
    }

    public function forCampaign(Campaign $campaign): Response
    {
        $obligations = $this->directory->forCampaign($campaign);

        $paid = collect($obligations)->where('status', 'paid')->count();
        $unpaid = collect($obligations)->where('status', 'unpaid')->count();
        $pending = collect($obligations)->where('status', 'submitted')->count();
        $overdue = collect($obligations)->where('status', 'overdue')->count();
        $rejected = collect($obligations)->where('status', 'rejected')->count();

        return Inertia::render('admin/campaigns/contributions', [
            'campaign' => [
                'id' => (string) $campaign->id,
                'title' => $campaign->title,
            ],
            'contributions' => $obligations,
            'stats' => [
                'paid' => $paid,
                'unpaid' => $unpaid,
                'pending' => $pending,
                'overdue' => $overdue,
                'rejected' => $rejected,
            ],
        ]);
    }

    public function outstanding(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'unpaid');

        if (! in_array($status, ['unpaid', 'overdue', 'rejected', 'submitted', 'all'], true)) {
            $status = 'unpaid';
        }

        $paginator = $this->directory->paginateAdmin($search, $status === 'all' ? 'all' : $status);

        return Inertia::render('admin/outstanding', [
            ...CampaignContributionResource::page($paginator),
            'filters' => ['search' => $search, 'status' => $status],
        ]);
    }
}
