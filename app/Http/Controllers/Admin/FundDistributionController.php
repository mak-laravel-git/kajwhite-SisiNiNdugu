<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreFundDistributionRequest;
use App\Http\Requests\Admin\UpdateFundDistributionVisibilityRequest;
use App\Models\Campaign;
use App\Models\FundDistribution;
use App\Services\FundDistributionDirectoryService;
use App\Services\FundDistributionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class FundDistributionController extends Controller
{
    public function __construct(
        private FundDistributionDirectoryService $directory,
        private FundDistributionService $distributions,
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');
        $paginator = $this->directory->paginateAdmin($search, $status);

        $items = collect($paginator->items())
            ->map(fn (FundDistribution $distribution): array => $this->distributions->toArray($distribution))
            ->values()
            ->all();

        $all = FundDistribution::query()->get(['status', 'distributed_amount_cents']);

        return Inertia::render('admin/distributions/index', [
            'items' => $items,
            'pagination' => [
                'currentPage' => $paginator->currentPage(),
                'lastPage' => $paginator->lastPage(),
                'total' => $paginator->total(),
                'perPage' => $paginator->perPage(),
            ],
            'filters' => ['search' => $search, 'status' => $status],
            'stats' => [
                'totalDistributedCents' => (int) $all->sum('distributed_amount_cents'),
                'pendingCount' => $all->whereIn('status', ['pending', 'ready_for_distribution'])->count(),
                'reconciledCount' => $all->where('status', 'reconciled')->count(),
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/distributions/create', [
            'campaigns' => $this->directory->campaignsEligibleForCreate(),
            'feePerContributionCents' => $this->distributions->feePerContributionCents(),
        ]);
    }

    public function store(StoreFundDistributionRequest $request): RedirectResponse
    {
        $campaign = Campaign::query()->findOrFail($request->validated('campaignId'));

        $distribution = $this->distributions->createFromCampaign($campaign, $request->user(), [
            'recipientName' => $request->validated('recipientName'),
            'recipientRelationship' => $request->validated('recipientRelationship'),
            'feeSettlement' => $request->validated('feeSettlement'),
            'paymentReference' => $request->validated('paymentReference'),
            'distributionDate' => $request->validated('distributionDate'),
            'adminNotes' => $request->validated('adminNotes'),
            'recipientVisible' => $request->boolean('recipientVisible', true),
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Fund distribution recorded.',
        ]);

        return redirect()->route('admin.distributions.show', $distribution);
    }

    public function show(FundDistribution $distribution): Response
    {
        return Inertia::render('admin/distributions/show', [
            'distribution' => $this->distributions->toArray($distribution),
        ]);
    }

    public function reconcile(Request $request, FundDistribution $distribution): RedirectResponse
    {
        $this->distributions->markReconciled($distribution, $request->user());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Distribution marked as reconciled.',
        ]);

        return redirect()->route('admin.distributions.show', $distribution);
    }

    public function visibility(
        UpdateFundDistributionVisibilityRequest $request,
        FundDistribution $distribution,
    ): RedirectResponse {
        $this->distributions->setRecipientVisible(
            $distribution,
            $request->user(),
            $request->boolean('recipientVisible'),
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $request->boolean('recipientVisible')
                ? 'Bereaved member can view this distribution.'
                : 'Bereaved member visibility turned off.',
        ]);

        return back();
    }

    public function administrativeFees(): Response
    {
        $paginator = $this->directory->paginateAdministrativeFees();

        return Inertia::render('admin/administrative-fees', [
            'items' => collect($paginator->items())->map($this->directory->administrativeFeeRow(...))->values()->all(),
            'pagination' => [
                'currentPage' => $paginator->currentPage(),
                'lastPage' => $paginator->lastPage(),
                'total' => $paginator->total(),
                'perPage' => $paginator->perPage(),
            ],
            'feePerContributionCents' => $this->distributions->feePerContributionCents(),
            'totalFeeCents' => (int) FundDistribution::query()->sum('administrative_fee_cents'),
            'verifiedContributionsTotal' => (int) FundDistribution::query()->sum('verified_contributions_count'),
        ]);
    }
}
