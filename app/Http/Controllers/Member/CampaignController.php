<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Http\Resources\CampaignResource;
use App\Models\Campaign;
use App\Services\CampaignDirectoryService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CampaignController extends Controller
{
    public function __construct(private CampaignDirectoryService $directory) {}

    public function index(Request $request): Response
    {
        $profile = $request->user()->memberProfile;

        $campaigns = $profile === null
            ? collect()
            : $this->directory->forMember($profile);

        return Inertia::render('member/campaigns/index', [
            'campaigns' => $campaigns->map(function (Campaign $campaign) use ($profile): array {
                $obligation = $profile === null
                    ? null
                    : $campaign->obligations->first();

                return CampaignResource::make($campaign)->withObligation($obligation)->resolve();
            })->values()->all(),
        ]);
    }

    public function show(Request $request, Campaign $campaign): Response
    {
        abort_unless(
            in_array($campaign->status->value, ['published', 'closed'], true),
            404,
        );

        $profile = $request->user()->memberProfile;
        $obligation = $profile === null ? null : $this->directory->obligationFor($campaign, $profile);

        return Inertia::render('member/campaigns/show', [
            'campaign' => CampaignResource::make($campaign)->withObligation($obligation)->resolve(),
        ]);
    }
}
