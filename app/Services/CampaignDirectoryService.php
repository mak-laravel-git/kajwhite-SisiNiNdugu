<?php

namespace App\Services;

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\CampaignStatusEnum;
use App\Enums\CampaignVisibilityEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class CampaignDirectoryService
{
    public const PER_PAGE = 12;

    /**
     * @return LengthAwarePaginator<int, Campaign>
     */
    public function paginateAdmin(string $search = '', string $status = 'all'): LengthAwarePaginator
    {
        return Campaign::query()
            ->with('claim')
            ->withCount('obligations')
            ->when(CampaignStatusEnum::tryFrom($status) !== null, fn (Builder $query) => $query->where('status', $status))
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->where('title', 'like', "%{$search}%")
                        ->orWhere('deceased_name', 'like', "%{$search}%");
                });
            })
            ->latest('id')
            ->paginate(self::PER_PAGE)
            ->withQueryString();
    }

    /**
     * @return LengthAwarePaginator<int, Campaign>
     */
    public function paginatePublic(string $search = ''): LengthAwarePaginator
    {
        return Campaign::query()
            ->where('status', CampaignStatusEnum::Published)
            ->where('visibility', CampaignVisibilityEnum::Public)
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->where('title', 'like', "%{$search}%")
                        ->orWhere('deceased_name', 'like', "%{$search}%");
                });
            })
            ->withSum(['obligations as collected_cents' => fn (Builder $query) => $query->where('status', CampaignObligationStatusEnum::Paid)], 'amount_due_cents')
            ->latest('announcement_at')
            ->paginate(self::PER_PAGE)
            ->withQueryString();
    }

    /**
     * Member-visible campaigns (published, public or members_only) with optional own obligation.
     *
     * @return Collection<int, Campaign>
     */
    public function forMember(MemberProfile $profile): Collection
    {
        return Campaign::query()
            ->whereIn('status', [CampaignStatusEnum::Published, CampaignStatusEnum::Closed])
            ->whereIn('visibility', [CampaignVisibilityEnum::Public, CampaignVisibilityEnum::MembersOnly])
            ->with(['obligations' => fn ($query) => $query->where('member_profile_id', $profile->id)])
            ->latest('announcement_at')
            ->get();
    }

    public function obligationFor(Campaign $campaign, MemberProfile $profile): ?CampaignObligation
    {
        return $campaign->obligations()
            ->where('member_profile_id', $profile->id)
            ->first();
    }
}
