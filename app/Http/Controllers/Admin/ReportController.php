<?php

namespace App\Http\Controllers\Admin;

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\FundDistributionStatusEnum;
use App\Http\Controllers\Controller;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\FundDistribution;
use App\Models\MemberProfile;
use App\Services\AdminDashboardService;
use App\Services\OutstandingContributionService;
use App\Services\Reports\CampaignsReport;
use App\Services\Reports\ContributionsReport;
use App\Services\Reports\DistributionsReport;
use App\Services\Reports\JoiningFeesReport;
use App\Services\Reports\MembersReport;
use App\Services\Reports\Report;
use App\Support\CsvExport;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    /** @var array<string, class-string<Report>> */
    public const REPORTS = [
        'members' => MembersReport::class,
        'contributions' => ContributionsReport::class,
        'campaigns' => CampaignsReport::class,
        'joining-fees' => JoiningFeesReport::class,
        'distributions' => DistributionsReport::class,
    ];

    public function index(AdminDashboardService $dashboard, OutstandingContributionService $outstanding): Response
    {
        return Inertia::render('admin/reports/index', [
            'summary' => [
                'members' => MemberProfile::query()->count(),
                'contributionsCents' => (int) CampaignObligation::query()->where('status', CampaignObligationStatusEnum::Paid)->sum('amount_due_cents'),
                'campaigns' => Campaign::query()->count(),
                'joiningFeesCents' => $dashboard->joiningFeeStats()['verifiedTotalCents'],
                'outstanding' => $outstanding->summary()['records'],
                'distributedCents' => (int) FundDistribution::query()
                    ->whereIn('status', [FundDistributionStatusEnum::Distributed, FundDistributionStatusEnum::Reconciled])
                    ->sum('distributed_amount_cents'),
            ],
        ]);
    }

    public function show(Request $request): Response
    {
        $slug = (string) $request->route('report');
        $report = app(self::REPORTS[$slug]);
        $filters = $report->filters($request);
        $paginator = $report->paginate($filters);

        return Inertia::render("admin/reports/{$slug}", [
            'headers' => $report->headers(),
            'rows' => collect($paginator->items())->map($report->cells(...))->values()->all(),
            'pagination' => [
                'currentPage' => $paginator->currentPage(),
                'lastPage' => $paginator->lastPage(),
                'total' => $paginator->total(),
                'perPage' => $paginator->perPage(),
            ],
            'filters' => $filters,
            'selects' => $this->selects([
                ...$report->extraFilters(),
                ['key' => 'status', 'label' => 'All statuses', 'options' => $report->statusOptions()],
            ]),
            'showDates' => true,
            'stats' => $report->stats($filters),
            'chart' => $report->chart($filters),
            'exportUrl' => route('admin.reports.export', $slug, absolute: false),
        ]);
    }

    public function export(Request $request, string $report): StreamedResponse
    {
        $builder = app(self::REPORTS[$report]);

        return CsvExport::download(
            "snn-{$report}-report-".now()->toDateString().'.csv',
            $builder->headers(),
            $builder->rows($builder->filters($request)),
        );
    }

    /**
     * Options as a list, so their order survives the trip to the browser.
     *
     * @param  list<array{key: string, label: string, options: array<int|string, string>}>  $filters
     * @return list<array{key: string, label: string, options: list<array{value: string, label: string}>}>
     */
    private function selects(array $filters): array
    {
        return array_map(fn (array $filter): array => [
            ...$filter,
            'options' => collect($filter['options'])
                ->map(fn (string $label, int|string $value): array => ['value' => (string) $value, 'label' => $label])
                ->values()
                ->all(),
        ], $filters);
    }
}
