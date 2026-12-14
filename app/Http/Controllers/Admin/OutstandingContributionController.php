<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CampaignObligation;
use App\Services\ContributionReminderService;
use App\Services\OutstandingContributionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class OutstandingContributionController extends Controller
{
    public function __construct(private OutstandingContributionService $outstanding) {}

    public function index(Request $request): Response
    {
        [$search, $status, $campaignId] = $this->filters($request);
        $paginator = $this->outstanding->paginate($search, $status, $campaignId);

        return Inertia::render('admin/outstanding', [
            'items' => collect($paginator->items())->map($this->outstanding->row(...))->values()->all(),
            'pagination' => [
                'currentPage' => $paginator->currentPage(),
                'lastPage' => $paginator->lastPage(),
                'total' => $paginator->total(),
                'perPage' => $paginator->perPage(),
            ],
            'filters' => [
                'search' => $search,
                'status' => $status,
                'campaign' => $campaignId === null ? '' : (string) $campaignId,
            ],
            'summary' => $this->outstanding->summary($search, $status, $campaignId),
            'campaigns' => $this->outstanding->campaignOptions(),
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        [$search, $status, $campaignId] = $this->filters($request);

        return response()->streamDownload(function () use ($search, $status, $campaignId): void {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, ['Member', 'Membership #', 'Membership status', 'Campaign', 'Amount (USD)', 'Status', 'Deadline', 'Days overdue'], escape: '');

            foreach ($this->outstanding->all($search, $status, $campaignId) as $obligation) {
                $row = $this->outstanding->row($obligation);

                fputcsv($handle, array_map($this->escapeFormula(...), [
                    $row['memberName'],
                    (string) $row['membershipNumber'],
                    $row['membershipStatusLabel'],
                    $row['campaignTitle'],
                    number_format($row['amountCents'] / 100, 2, '.', ''),
                    $row['statusLabel'],
                    $obligation->campaign?->due_at?->toDateString() ?? '',
                    (string) $row['daysOverdue'],
                ]), escape: '');
            }

            fclose($handle);
        }, 'snn-outstanding-'.now()->toDateString().'.csv', ['Content-Type' => 'text/csv']);
    }

    public function remind(Request $request, CampaignObligation $obligation, ContributionReminderService $reminders): RedirectResponse
    {
        $sent = $reminders->remind($obligation, $request->user());

        Inertia::flash('toast', $sent
            ? ['type' => 'success', 'message' => 'Reminder sent.']
            : ['type' => 'error', 'message' => 'Nothing is owed on this record, or a reminder was already sent today.']);

        return back();
    }

    /**
     * @return array{string, string, int|null}
     */
    private function filters(Request $request): array
    {
        $campaignId = $request->integer('campaign');

        return [
            trim((string) $request->query('search', '')),
            $this->outstanding->normalizeFilter((string) $request->query('status', '')),
            $campaignId > 0 ? $campaignId : null,
        ];
    }

    /**
     * Stop spreadsheet apps from running a member-supplied value as a formula.
     */
    private function escapeFormula(string $value): string
    {
        return preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'".$value : $value;
    }
}
