<?php

namespace App\Services;

use App\Enums\CampaignStatusEnum;
use App\Enums\CampaignVisibilityEnum;
use App\Models\Campaign;
use App\Models\Receipt;
use Illuminate\Database\Eloquent\Collection;

class PublicStatsService
{
    public function __construct(private AdminDashboardService $dashboard) {}

    /**
     * Home-page figures. Definitions are PROPOSED (public figures are OPEN in the master context).
     *
     * @return array{members: int, eligibleMembers: int, campaigns: int, collectedCents: int, familiesSupported: int}
     */
    public function homeStats(): array
    {
        $members = $this->dashboard->memberStats();

        return [
            'members' => $members['totalMembers'],
            'eligibleMembers' => $members['eligible'],
            'campaigns' => Campaign::query()
                ->whereIn('status', [CampaignStatusEnum::Published, CampaignStatusEnum::Closed])
                ->count(),
            'collectedCents' => (int) Receipt::query()->whereNotNull('campaign_id')->sum('amount_cents'),
            'familiesSupported' => Campaign::query()->where('status', CampaignStatusEnum::Closed)->count(),
        ];
    }

    /**
     * @return Collection<int, Campaign>
     */
    public function featuredCampaigns(int $limit = 3): Collection
    {
        return Campaign::query()
            ->where('status', CampaignStatusEnum::Published)
            ->where('visibility', CampaignVisibilityEnum::Public)
            ->latest('announcement_at')
            ->limit($limit)
            ->get();
    }
}
