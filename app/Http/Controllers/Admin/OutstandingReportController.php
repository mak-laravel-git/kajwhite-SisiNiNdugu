<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CampaignObligation;
use App\Services\OutstandingContributionService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class OutstandingReportController extends Controller
{
    public function __invoke(Request $request, OutstandingContributionService $outstanding): Response
    {
        $search = trim($request->string('search')->value());
        $status = $outstanding->normalizeFilter($request->string('status')->value());
        $campaignId = $request->integer('campaign') > 0 ? $request->integer('campaign') : null;

        $paginator = $outstanding->paginate($search, $status, $campaignId);
        $summary = $outstanding->summary($search, $status, $campaignId);

        return Inertia::render('admin/reports/outstanding', [
            'headers' => ['Member', 'Campaign', 'Required', 'Deadline', 'Days Overdue', 'Status'],
            'rows' => collect($paginator->items())
                ->map(fn (CampaignObligation $obligation): array => $this->cells($outstanding->row($obligation)))
                ->values()
                ->all(),
            'pagination' => [
                'currentPage' => $paginator->currentPage(),
                'lastPage' => $paginator->lastPage(),
                'total' => $paginator->total(),
                'perPage' => $paginator->perPage(),
            ],
            'filters' => [
                'search' => $search,
                'status' => $status === OutstandingContributionService::FILTER_ALL ? '' : $status,
                'campaign' => $campaignId === null ? '' : (string) $campaignId,
            ],
            'selects' => [
                [
                    'key' => 'campaign',
                    'label' => 'All campaigns',
                    'options' => collect($outstanding->campaignOptions())
                        ->map(fn (array $campaign): array => ['value' => (string) $campaign['id'], 'label' => $campaign['title']])
                        ->values()
                        ->all(),
                ],
                [
                    'key' => 'status',
                    'label' => 'All outstanding',
                    'options' => [
                        ['value' => 'overdue', 'label' => 'Overdue'],
                        ['value' => 'unpaid', 'label' => 'Unpaid'],
                        ['value' => 'rejected', 'label' => 'Rejected'],
                        ['value' => 'submitted', 'label' => 'Submitted'],
                    ],
                ],
            ],
            'showDates' => false,
            'stats' => [
                ['label' => 'Outstanding', 'value' => $summary['records']],
                ['label' => 'Overdue', 'value' => $summary['overdue']],
                ['label' => 'Total Amount', 'value' => '$'.number_format($summary['totalCents'] / 100, 2)],
            ],
            'chart' => [
                'title' => 'Outstanding records',
                'format' => 'number',
                'data' => [
                    ['label' => 'Overdue', 'value' => $summary['overdue']],
                    ['label' => 'Not yet due', 'value' => $summary['records'] - $summary['overdue']],
                ],
            ],
            'summary' => $summary,
            'exportUrl' => route('admin.outstanding.export', absolute: false),
        ]);
    }

    /**
     * @param  array{memberName: string, campaignTitle: string, amountCents: int, dueAt: string|null, daysOverdue: int, statusLabel: string}  $row
     * @return list<string>
     */
    private function cells(array $row): array
    {
        return [
            $row['memberName'],
            $row['campaignTitle'],
            '$'.number_format($row['amountCents'] / 100, 2),
            $row['dueAt'] === null ? '—' : Carbon::parse($row['dueAt'])->format('M j, Y'),
            $row['daysOverdue'] > 0 ? $row['daysOverdue'].' days' : '—',
            $row['statusLabel'],
        ];
    }
}
