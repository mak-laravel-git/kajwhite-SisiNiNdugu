<?php

namespace App\Http\Resources;

use App\Enums\CampaignStatusEnum;
use App\Enums\CampaignVisibilityEnum;
use App\Models\Announcement;
use App\Models\Campaign;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Announcement for the admin pages. The website and the member portal use
 * published(), which links a campaign only when that reader may open it.
 *
 * @mixin Announcement
 */
class AnnouncementResource extends JsonResource
{
    public static $wrap = null;

    /**
     * @return array<string, mixed>
     */
    public static function published(Announcement $announcement, bool $forMember = false): array
    {
        $campaign = $announcement->campaign;
        $canOpen = $campaign !== null && ($forMember
            ? in_array($campaign->status, [CampaignStatusEnum::Published, CampaignStatusEnum::Closed], true)
            : $campaign->status === CampaignStatusEnum::Published
                && $campaign->visibility === CampaignVisibilityEnum::Public);

        return [
            ...self::content($announcement),
            'campaign' => $canOpen ? self::campaignLink($campaign) : null,
        ];
    }

    /**
     * @param  LengthAwarePaginator<int, Announcement>  $paginator
     * @return array{currentPage: int, lastPage: int, total: int, perPage: int}
     */
    public static function pagination(LengthAwarePaginator $paginator): array
    {
        return [
            'currentPage' => $paginator->currentPage(),
            'lastPage' => $paginator->lastPage(),
            'total' => $paginator->total(),
            'perPage' => $paginator->perPage(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var Announcement $announcement */
        $announcement = $this->resource;

        return [
            ...self::content($announcement),
            'status' => $announcement->status->value,
            'campaignId' => $announcement->campaign_id === null ? null : (string) $announcement->campaign_id,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private static function content(Announcement $announcement): array
    {
        return [
            'id' => (string) $announcement->id,
            'title' => $announcement->title,
            'deceasedName' => $announcement->deceased_name,
            'dateOfDeath' => $announcement->date_of_death?->toDateString(),
            'description' => $announcement->description,
            // The version changes with the file, so a replaced photo is not served from cache.
            'photoUrl' => $announcement->photo_path === null ? null : route(
                'public.announcements.photo',
                ['announcement' => $announcement->id, 'v' => substr(md5($announcement->photo_path), 0, 8)],
                false,
            ),
            'publishedAt' => $announcement->published_at?->toIso8601String(),
        ];
    }

    /**
     * @return array{id: string, title: string}
     */
    private static function campaignLink(Campaign $campaign): array
    {
        return ['id' => (string) $campaign->id, 'title' => $campaign->title];
    }
}
