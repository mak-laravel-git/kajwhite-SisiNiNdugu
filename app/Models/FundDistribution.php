<?php

namespace App\Models;

use App\Enums\CampaignCollectionMethodEnum;
use App\Enums\FeeSettlementEnum;
use App\Enums\FundDistributionStatusEnum;
use Database\Factories\FundDistributionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'campaign_id', 'claim_id', 'recipient_name', 'recipient_relationship',
    'recipient_member_profile_id', 'collection_method', 'verified_contributions_count',
    'total_expected_cents', 'total_collected_cents', 'administrative_fee_cents',
    'distribution_amount_cents', 'distributed_amount_cents', 'remaining_balance_cents',
    'fee_settlement', 'status', 'distribution_date', 'payment_reference',
    'admin_notes', 'recipient_visible', 'recorded_by',
])]
class FundDistribution extends Model
{
    /** @use HasFactory<FundDistributionFactory> */
    use HasFactory;

    /**
     * @return BelongsTo<Campaign, $this>
     */
    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }

    /**
     * @return BelongsTo<Claim, $this>
     */
    public function claim(): BelongsTo
    {
        return $this->belongsTo(Claim::class);
    }

    /**
     * @return BelongsTo<MemberProfile, $this>
     */
    public function recipientMemberProfile(): BelongsTo
    {
        return $this->belongsTo(MemberProfile::class, 'recipient_member_profile_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function recorder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'collection_method' => CampaignCollectionMethodEnum::class,
            'fee_settlement' => FeeSettlementEnum::class,
            'status' => FundDistributionStatusEnum::class,
            'distribution_date' => 'date',
            'recipient_visible' => 'boolean',
        ];
    }
}
