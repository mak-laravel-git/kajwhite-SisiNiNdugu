<?php

namespace App\Http\Controllers\Member;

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
        $profile = $request->user()->memberProfile;

        abort_if($profile === null, 404);

        return Inertia::render('member/receipts/index', [
            'receipts' => $this->directory->receiptsForMember($profile),
        ]);
    }

    public function show(Request $request, Receipt $receipt): Response
    {
        $profile = $request->user()->memberProfile;

        abort_if($profile === null, 404);
        abort_unless((int) $receipt->member_profile_id === (int) $profile->id, 403);

        return Inertia::render('member/receipts/show', [
            'receipt' => $this->receipts->toArray($receipt),
        ]);
    }
}
