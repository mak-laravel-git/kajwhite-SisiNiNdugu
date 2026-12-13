<?php

namespace App\Models;

use Database\Factories\ReceiptFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'receipt_number', 'member_profile_id', 'campaign_obligation_id',
    'joining_fee_obligation_id', 'campaign_id', 'label', 'amount_cents',
    'zelle_reference', 'paid_at', 'verified_at', 'verified_by',
])]
class Receipt extends Model
{
    /** @use HasFactory<ReceiptFactory> */
    use HasFactory;

    /**
     * @return BelongsTo<MemberProfile, $this>
     */
    public function memberProfile(): BelongsTo
    {
        return $this->belongsTo(MemberProfile::class);
    }

    /**
     * @return BelongsTo<CampaignObligation, $this>
     */
    public function campaignObligation(): BelongsTo
    {
        return $this->belongsTo(CampaignObligation::class);
    }

    /**
     * @return BelongsTo<JoiningFeeObligation, $this>
     */
    public function joiningFeeObligation(): BelongsTo
    {
        return $this->belongsTo(JoiningFeeObligation::class);
    }

    /**
     * @return BelongsTo<Campaign, $this>
     */
    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'paid_at' => 'date',
            'verified_at' => 'datetime',
        ];
    }
}
