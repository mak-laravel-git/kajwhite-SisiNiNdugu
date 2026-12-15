<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreMemberImportRequest;
use App\Models\MemberImportBatch;
use App\Models\MemberImportRow;
use App\Services\MemberImportService;
use App\Support\CsvExport;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MemberImportController extends Controller
{
    public function __construct(private MemberImportService $imports) {}

    public function index(): Response
    {
        return Inertia::render('admin/members/import', [
            'batches' => MemberImportBatch::query()
                ->with('uploader')
                ->latest('id')
                ->limit(20)
                ->get()
                ->map(fn (MemberImportBatch $batch): array => $this->batchData($batch))
                ->all(),
            'maxRows' => MemberImportService::MAX_ROWS,
        ]);
    }

    public function store(StoreMemberImportRequest $request): RedirectResponse
    {
        $batch = $this->imports->preview($request->file('file'), $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'File checked. Review the rows, then confirm the import.']);

        return redirect()->route('admin.members.import.show', $batch);
    }

    public function show(Request $request, MemberImportBatch $batch): Response
    {
        $status = (string) $request->query('status', 'all');
        $rows = $this->imports->paginateRows($batch, $status);

        return Inertia::render('admin/members/import-show', [
            'batch' => $this->batchData($batch->load('uploader')),
            'counts' => $this->imports->counts($batch),
            'columns' => array_keys($batch->detected_columns ?? []),
            'items' => collect($rows->items())->map(fn (MemberImportRow $row): array => [
                'id' => (string) $row->id,
                'rowNumber' => $row->row_number,
                'status' => $row->status,
                'membershipNumber' => $row->membership_number,
                'name' => $row->name,
                'email' => $row->email,
                'errors' => $row->errors ?? [],
                'notes' => $row->payload['notes'] ?? [],
            ])->all(),
            'pagination' => [
                'currentPage' => $rows->currentPage(),
                'lastPage' => $rows->lastPage(),
                'total' => $rows->total(),
                'perPage' => $rows->perPage(),
            ],
            'filters' => ['status' => $status],
        ]);
    }

    public function confirm(Request $request, MemberImportBatch $batch): RedirectResponse
    {
        $created = $this->imports->confirm($batch, $request->user());

        Inertia::flash('toast', $created > 0
            ? ['type' => 'success', 'message' => "{$created} members imported. No emails were sent."]
            : ['type' => 'info', 'message' => 'Nothing to import: there are no ready rows.']);

        return redirect()->route('admin.members.import.show', $batch);
    }

    public function activation(Request $request, MemberImportBatch $batch): RedirectResponse
    {
        $sent = $this->imports->sendActivation($batch, $request->user());

        Inertia::flash('toast', $sent > 0
            ? ['type' => 'success', 'message' => "{$sent} activation emails queued."]
            : ['type' => 'info', 'message' => 'Every imported member already has an activation email.']);

        return redirect()->route('admin.members.import.show', $batch);
    }

    public function errors(MemberImportBatch $batch): StreamedResponse
    {
        return CsvExport::download(
            "member-import-{$batch->id}-errors.csv",
            ['Row', 'Membership #', 'Name', 'Email', 'Status', 'Problem'],
            $this->imports->errorRows($batch),
        );
    }

    public function template(): StreamedResponse
    {
        return CsvExport::download('snn-member-import-template.csv', MemberImportService::TEMPLATE_HEADERS, []);
    }

    /**
     * @return array<string, mixed>
     */
    private function batchData(MemberImportBatch $batch): array
    {
        return [
            'id' => (string) $batch->id,
            'fileName' => $batch->file_name,
            'status' => $batch->status,
            'totalRows' => $batch->total_rows,
            'uploadedBy' => $batch->uploader?->name,
            'createdAt' => $batch->created_at?->toIso8601String(),
            'importedAt' => $batch->imported_at?->toIso8601String(),
        ];
    }
}
