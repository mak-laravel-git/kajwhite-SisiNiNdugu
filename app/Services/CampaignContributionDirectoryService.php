<?php

namespace App\Services;

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\CampaignStatusEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use App\Models\Receipt;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class CampaignContributionDirectoryService
{
    private const PER_PAGE = 15;

    /**
     * @return list<array<string, mixed>>
     */
    public function forMember(MemberProfile $profile): array
    {
        return CampaignObligation::query()
            ->with(['campaign', 'receipt'])
            ->where('member_profile_id', $profile->id)
            ->latest('id')
            ->get()
            ->map(fn (CampaignObligation $obligation): array => $this->listItem($obligation))
            ->all();
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function outstandingForMember(MemberProfile $profile): array
    {
        return CampaignObligation::query()
            ->with(['campaign', 'receipt'])
            ->where('member_profile_id', $profile->id)
            ->whereIn('status', [
                CampaignObligationStatusEnum::Unpaid,
                CampaignObligationStatusEnum::Submitted,
                CampaignObligationStatusEnum::Rejected,
                CampaignObligationStatusEnum::Overdue,
            ])
            ->latest('id')
            ->get()
            ->map(fn (CampaignObligation $obligation): array => $this->listItem($obligation))
            ->all();
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function historyForMember(MemberProfile $profile): array
    {
        return CampaignObligation::query()
            ->with(['campaign', 'receipt'])
            ->where('member_profile_id', $profile->id)
            ->whereIn('status', [
                CampaignObligationStatusEnum::Paid,
                CampaignObligationStatusEnum::Rejected,
                CampaignObligationStatusEnum::Submitted,
            ])
            ->latest('id')
            ->get()
            ->map(fn (CampaignObligation $obligation): array => $this->listItem($obligation))
            ->all();
    }

    /**
     * Member dashboard numbers. Paid is what has a receipt (joining fee included).
     *
     * @return array{totalPaidCents: int, outstandingCount: int, overdueCount: int, pendingCount: int}
     */
    public function memberSummary(MemberProfile $profile): array
    {
        $obligations = CampaignObligation::query()->where('member_profile_id', $profile->id);

        return [
            'totalPaidCents' => (int) Receipt::query()->where('member_profile_id', $profile->id)->sum('amount_cents'),
            'outstandingCount' => (clone $obligations)->owed()->count(),
            'overdueCount' => (clone $obligations)->pastDue()->count(),
            'pendingCount' => (clone $obligations)->where('status', CampaignObligationStatusEnum::Submitted)->count(),
        ];
    }

    /**
     * Published campaigns with the member's own record, if they have one.
     *
     * @return list<array{id: string, title: string, amountCents: int, dueAt: string|null, status: string|null}>
     */
    public function activeCampaignsFor(MemberProfile $profile): array
    {
        return Campaign::query()
            ->where('status', CampaignStatusEnum::Published)
            ->with(['obligations' => fn ($query) => $query->where('member_profile_id', $profile->id)])
            ->latest('announcement_at')
            ->get()
            ->map(function (Campaign $campaign): array {
                $obligation = $campaign->obligations->first();

                return [
                    'id' => (string) $campaign->id,
                    'title' => $campaign->title,
                    'amountCents' => $obligation->amount_due_cents ?? $campaign->amount_per_member_cents,
                    'dueAt' => $campaign->due_at?->toIso8601String(),
                    'status' => $obligation?->status->value,
                ];
            })
            ->all();
    }

    /**
     * @return LengthAwarePaginator<int, CampaignObligation>
     */
    public function paginateAdmin(string $search = '', string $status = 'submitted'): LengthAwarePaginator
    {
        return CampaignObligation::query()
            ->with(['campaign', 'memberProfile.user', 'submissions'])
            ->when(
                $status !== 'all' && CampaignObligationStatusEnum::tryFrom($status) !== null,
                fn (Builder $query) => $query->where('status', $status),
            )
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->whereHas('campaign', fn (Builder $q) => $q->where('title', 'like', "%{$search}%"))
                        ->orWhereHas('memberProfile.user', function (Builder $userQuery) use ($search): void {
                            $userQuery->where('name', 'like', "%{$search}%")
                                ->orWhere('email', 'like', "%{$search}%");
                        })
                        ->orWhereHas('memberProfile', fn (Builder $q) => $q->where('membership_number', $search));
                });
            })
            ->latest('updated_at')
            ->paginate(self::PER_PAGE)
            ->withQueryString();
    }

    /**
     * @return LengthAwarePaginator<int, CampaignObligation>
     */
    public function paginateForCampaign(Campaign $campaign): LengthAwarePaginator
    {
        return CampaignObligation::query()
            ->with(['campaign', 'memberProfile.user', 'receipt', 'submissions'])
            ->where('campaign_id', $campaign->id)
            ->orderBy('id')
            ->paginate(self::PER_PAGE);
    }

    /**
     * @return array<string, int> status => number of the campaign's records
     */
    public function statusCounts(Campaign $campaign): array
    {
        return CampaignObligation::query()
            ->where('campaign_id', $campaign->id)
            ->toBase()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status')
            ->map(fn ($total): int => (int) $total)
            ->all();
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function receiptsForMember(MemberProfile $profile): array
    {
        return Receipt::query()
            ->where('member_profile_id', $profile->id)
            ->latest('verified_at')
            ->get()
            ->map(fn (Receipt $receipt): array => app(ReceiptService::class)->toArray($receipt))
            ->all();
    }

    /**
     * @return LengthAwarePaginator<int, Receipt>
     */
    public function paginateReceipts(string $search = ''): LengthAwarePaginator
    {
        return Receipt::query()
            ->with(['memberProfile.user', 'campaign'])
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->where('receipt_number', 'like', "%{$search}%")
                        ->orWhere('label', 'like', "%{$search}%")
                        ->orWhereHas('memberProfile.user', function (Builder $userQuery) use ($search): void {
                            $userQuery->where('name', 'like', "%{$search}%")
                                ->orWhere('email', 'like', "%{$search}%");
                        });
                });
            })
            ->latest('verified_at')
            ->paginate(self::PER_PAGE)
            ->withQueryString();
    }

    /**
     * @return array<string, mixed>
     */
    public function listItem(CampaignObligation $obligation, bool $withMember = false): array
    {
        $obligation->loadMissing(['campaign', 'memberProfile.user', 'receipt', 'submissions']);
        $submission = $obligation->latestActiveSubmission();

        $item = [
            'id' => (string) $obligation->id,
            'campaignId' => (string) $obligation->campaign_id,
            'campaignTitle' => $obligation->campaign?->title ?? 'Campaign',
            'amountCents' => $obligation->amount_due_cents,
            'status' => $obligation->status->value,
            'dueAt' => $obligation->campaign?->due_at?->toIso8601String(),
            'daysOverdue' => $obligation->daysOverdue(),
            'suspendsOn' => $obligation->suspendsOn()?->toIso8601String(),
            'rejectionReason' => $obligation->rejection_reason,
            'paymentReference' => $submission?->reference,
            'submittedAt' => $submission?->submitted_at?->toIso8601String(),
            'verifiedAt' => $obligation->verified_at?->toIso8601String(),
            'receiptId' => $obligation->receipt?->id !== null
                ? (string) $obligation->receipt->id
                : null,
        ];

        if ($withMember) {
            $item['member'] = [
                'id' => (string) ($obligation->memberProfile?->id ?? ''),
                'fullName' => $obligation->memberProfile?->user?->name ?? '',
                'email' => $obligation->memberProfile?->user?->email ?? '',
                'membershipNumber' => $obligation->memberProfile?->membership_number,
            ];
        }

        return $item;
    }

    public function pendingVerificationCount(): int
    {
        return CampaignObligation::query()
            ->where('status', CampaignObligationStatusEnum::Submitted)
            ->count();
    }
}
