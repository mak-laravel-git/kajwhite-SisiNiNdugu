<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Receipt;
use App\Services\CampaignContributionDirectoryService;
use App\Services\ReceiptService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReceiptController extends Controller
{
    public function __construct(
        private CampaignContributionDirectoryService $directory,
        private ReceiptService $receipts,
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $paginator = $this->directory->paginateReceipts($search);

        return Inertia::render('admin/receipts/index', [
            'items' => collect($paginator->items())
                ->map(fn (Receipt $receipt): array => $this->receipts->toArray($receipt))
                ->values()
                ->all(),
            'pagination' => [
                'currentPage' => $paginator->currentPage(),
                'lastPage' => $paginator->lastPage(),
                'total' => $paginator->total(),
                'perPage' => $paginator->perPage(),
            ],
            'filters' => ['search' => $search],
        ]);
    }

    public function show(Receipt $receipt): Response
    {
        return Inertia::render('admin/receipts/show', [
            'receipt' => $this->receipts->toArray($receipt),
        ]);
    }
}
