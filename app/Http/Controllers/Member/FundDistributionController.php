<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Models\FundDistribution;
use App\Services\FundDistributionDirectoryService;
use App\Services\FundDistributionService;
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
        $profile = $request->user()->memberProfile;

        abort_if($profile === null, 404);

        return Inertia::render('member/distributions/index', [
            'distributions' => $this->directory->forMember($profile),
        ]);
    }

    public function show(Request $request, FundDistribution $distribution): Response
    {
        $profile = $request->user()->memberProfile;

        abort_if($profile === null, 404);
        abort_unless(
            (int) $distribution->recipient_member_profile_id === (int) $profile->id
            && $distribution->recipient_visible,
            403,
        );

        return Inertia::render('member/distributions/show', [
            'distribution' => $this->distributions->toArray($distribution),
        ]);
    }
}
