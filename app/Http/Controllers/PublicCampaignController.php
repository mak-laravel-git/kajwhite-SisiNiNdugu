<?php

namespace App\Http\Controllers;

use App\Enums\CampaignStatusEnum;
use App\Enums\CampaignVisibilityEnum;
use App\Http\Resources\CampaignResource;
use App\Models\Campaign;
use App\Services\CampaignDirectoryService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PublicCampaignController extends Controller
{
    public function __construct(private CampaignDirectoryService $directory) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));

        return Inertia::render('public/campaigns/index', [
            ...CampaignResource::page($this->directory->paginatePublic($search)),
            'filters' => ['search' => $search],
        ]);
    }

    public function show(Campaign $campaign): Response
    {
        abort_unless(
            $campaign->status === CampaignStatusEnum::Published
                && $campaign->visibility === CampaignVisibilityEnum::Public,
            404,
        );

        return Inertia::render('public/campaigns/show', [
            'campaign' => CampaignResource::make($campaign)->resolve(),
        ]);
    }
}
