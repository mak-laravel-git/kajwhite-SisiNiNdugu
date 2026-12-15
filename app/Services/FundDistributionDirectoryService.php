<?php

namespace App\Services;

use App\Models\Campaign;
use App\Models\FundDistribution;
use App\Models\MemberProfile;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class FundDistributionDirectoryService
{
    private const PER_PAGE = 15;

    public function __construct(private FundDistributionService $distributions) {}

    /**
     * @return LengthAwarePaginator<int, FundDistribution>
     */
    public function paginateAdmin(string $search = '', string $status = 'all'): LengthAwarePaginator
    {
        return FundDistribution::query()
            ->with(['campaign', 'recipientMemberProfile.user'])
            ->when(
                $status !== 'all',
                fn (Builder $query) => $query->where('status', $status),
            )
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->where('recipient_name', 'like', "%{$search}%")
                        ->orWhere('payment_reference', 'like', "%{$search}%")
                        ->orWhereHas('campaign', fn (Builder $q) => $q->where('title', 'like', "%{$search}%"));
                });
            })
            ->latest('id')
            ->paginate(self::PER_PAGE)
            ->withQueryString();
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function forMember(MemberProfile $profile): array
    {
        return FundDistribution::query()
            ->with(['campaign'])
            ->where('recipient_member_profile_id', $profile->id)
            ->where('recipient_visible', true)
            ->latest('id')
            ->get()
            ->map(fn (FundDistribution $distribution): array => $this->distributions->toArray($distribution))
            ->all();
    }

    /**
     * Campaigns that can receive a new distribution (published/closed, no existing row).
     *
     * @return list<array<string, mixed>>
     */
    public function campaignsEligibleForCreate(): array
    {
        return Campaign::query()
            ->with('claim')
            ->whereIn('status', ['published', 'closed'])
            ->whereDoesntHave('fundDistribution')
            ->latest('id')
            ->get()
            ->map(function (Campaign $campaign): array {
                $totals = $this->distributions->totalsForCampaign($campaign);

                return [
                    'id' => (string) $campaign->id,
                    'title' => $campaign->title,
                    'claimId' => $campaign->claim_id !== null ? (string) $campaign->claim_id : null,
                    'recipientName' => $campaign->claim?->next_of_kin_name,
                    'recipientRelationship' => $campaign->claim?->relationship?->label(),
                    'collectionMethod' => $campaign->collection_method->value,
                    'amountPerMemberCents' => $campaign->amount_per_member_cents,
                    ...$totals,
                ];
            })
            ->values()
            ->all();
    }

    /**
     * @return LengthAwarePaginator<int, FundDistribution>
     */
    public function paginateAdministrativeFees(): LengthAwarePaginator
    {
        return FundDistribution::query()
            ->with('campaign')
            ->latest('id')
            ->paginate(self::PER_PAGE);
    }

    /**
     * @return array<string, mixed>
     */
    public function administrativeFeeRow(FundDistribution $distribution): array
    {
        return [
            'id' => (string) $distribution->id,
            'campaignTitle' => $distribution->campaign?->title ?? 'Campaign',
            'verifiedContributionsCount' => $distribution->verified_contributions_count,
            'administrativeFeeCents' => $distribution->administrative_fee_cents,
            'feeSettlement' => $distribution->fee_settlement->value,
            'status' => $distribution->status->value,
            'distributionDate' => $distribution->distribution_date?->toDateString(),
        ];
    }
}
