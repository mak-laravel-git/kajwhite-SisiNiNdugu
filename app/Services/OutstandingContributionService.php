<?php

namespace App\Services;

use App\Enums\CampaignObligationStatusEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\LazyCollection;

/**
 * Admin view of money still owed. The outstanding page, its CSV export and the
 * outstanding report all read from here so their numbers agree.
 */
class OutstandingContributionService
{
    public const FILTER_ALL = 'outstanding';

    public const FILTERS = [self::FILTER_ALL, 'overdue', 'unpaid', 'rejected', 'submitted'];

    private const PER_PAGE = 15;

    public function normalizeFilter(string $filter): string
    {
        return in_array($filter, self::FILTERS, true) ? $filter : self::FILTER_ALL;
    }

    /**
     * @return LengthAwarePaginator<int, CampaignObligation>
     */
    public function paginate(string $search, string $filter, ?int $campaignId): LengthAwarePaginator
    {
        return $this->ordered($search, $filter, $campaignId)
            ->paginate(self::PER_PAGE)
            ->withQueryString();
    }

    /**
     * @return LazyCollection<int, CampaignObligation>
     */
    public function all(string $search = '', string $filter = self::FILTER_ALL, ?int $campaignId = null): LazyCollection
    {
        return $this->ordered($search, $filter, $campaignId)->lazy(200);
    }

    /**
     * @return array{records: int, overdue: int, totalCents: int}
     */
    public function summary(string $search = '', string $filter = self::FILTER_ALL, ?int $campaignId = null): array
    {
        $query = $this->query($search, $filter, $campaignId);

        return [
            'records' => (clone $query)->count(),
            'overdue' => (clone $query)->pastDue()->count(),
            'totalCents' => (int) (clone $query)->sum('amount_due_cents'),
        ];
    }

    /**
     * Campaigns that still have something outstanding, for the filter list.
     *
     * @return list<array{id: string, title: string}>
     */
    public function campaignOptions(): array
    {
        return Campaign::query()
            ->whereHas('obligations', fn (Builder $query) => $query->whereNot('status', CampaignObligationStatusEnum::Paid))
            ->latest('id')
            ->get(['id', 'title'])
            ->map(fn (Campaign $campaign): array => [
                'id' => (string) $campaign->id,
                'title' => $campaign->title,
            ])
            ->all();
    }

    /**
     * @return array{id: string, campaignTitle: string, memberProfileId: string, memberName: string, membershipNumber: int|null, membershipStatus: string|null, membershipStatusLabel: string, amountCents: int, status: string, statusLabel: string, dueAt: string|null, daysOverdue: int, canRemind: bool, lastRemindedAt: string|null}
     */
    public function row(CampaignObligation $obligation): array
    {
        $profile = $obligation->memberProfile;

        return [
            'id' => (string) $obligation->id,
            'campaignTitle' => $obligation->campaign?->title ?? 'Campaign',
            'memberProfileId' => (string) $obligation->member_profile_id,
            'memberName' => $profile?->user?->name ?? 'Member',
            'membershipNumber' => $profile?->membership_number,
            'membershipStatus' => $profile?->membership_status->value,
            'membershipStatusLabel' => ucfirst(str_replace('_', ' ', $profile?->membership_status->value ?? '')),
            'amountCents' => $obligation->amount_due_cents,
            'status' => $obligation->status->value,
            'statusLabel' => $obligation->status->label(),
            'dueAt' => $obligation->campaign?->due_at?->toIso8601String(),
            'daysOverdue' => $obligation->daysOverdue(),
            'canRemind' => $obligation->canBeReminded(),
            'lastRemindedAt' => $obligation->last_reminded_at?->toIso8601String(),
        ];
    }

    /**
     * Oldest deadline first, so the most urgent records lead.
     *
     * @return Builder<CampaignObligation>
     */
    private function ordered(string $search, string $filter, ?int $campaignId): Builder
    {
        return $this->query($search, $filter, $campaignId)
            ->with(['campaign', 'memberProfile.user'])
            ->orderBy(Campaign::query()->select('due_at')->whereColumn('campaigns.id', 'campaign_obligations.campaign_id'))
            ->orderBy('campaign_obligations.id');
    }

    /**
     * @return Builder<CampaignObligation>
     */
    private function query(string $search, string $filter, ?int $campaignId): Builder
    {
        $query = CampaignObligation::query();

        match ($this->normalizeFilter($filter)) {
            'overdue' => $query->pastDue(),
            'unpaid' => $query->where('status', CampaignObligationStatusEnum::Unpaid),
            'rejected' => $query->where('status', CampaignObligationStatusEnum::Rejected),
            'submitted' => $query->where('status', CampaignObligationStatusEnum::Submitted),
            default => $query->owed(),
        };

        return $query
            ->when($campaignId !== null, fn (Builder $query) => $query->where('campaign_id', $campaignId))
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->whereHas('campaign', fn (Builder $campaign) => $campaign->where('title', 'like', "%{$search}%"))
                        ->orWhereHas('memberProfile.user', function (Builder $user) use ($search): void {
                            $user->where('name', 'like', "%{$search}%")
                                ->orWhere('email', 'like', "%{$search}%");
                        })
                        ->orWhereHas('memberProfile', fn (Builder $profile) => $profile->where('membership_number', $search));
                });
            });
    }
}
