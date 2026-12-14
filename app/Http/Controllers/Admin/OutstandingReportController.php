<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\OutstandingContributionService;
use Inertia\Inertia;
use Inertia\Response;

class OutstandingReportController extends Controller
{
    public function __invoke(OutstandingContributionService $outstanding): Response
    {
        return Inertia::render('admin/reports/outstanding', [
            'rows' => $outstanding->all()->map($outstanding->row(...))->values()->all(),
            'summary' => $outstanding->summary(),
        ]);
    }
}
