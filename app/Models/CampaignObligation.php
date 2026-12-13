<?php

namespace App\Models;

use App\Enums\CampaignObligationStatusEnum;
use Database\Factories\CampaignObligationFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'campaign_id', 'member_profile_id', 'amount_due_cents', 'status',
    'verified_by', 'verified_at', 'rejection_reason',
])]
class CampaignObligation extends Model
{
    /** @use HasFactory<CampaignObligationFactory> */
    use HasFactory;

    /**
     * @return BelongsTo<Campaign, $this>
     */
    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }

    /**
     * @return BelongsTo<MemberProfile, $this>
     */
    public function memberProfile(): BelongsTo
    {
        return $this->belongsTo(MemberProfile::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    /**
     * @return HasMany<CampaignObligationSubmission, $this>
     */
    public function submissions(): HasMany
    {
        return $this->hasMany(CampaignObligationSubmission::class);
    }

    /**
     * @return HasOne<Receipt, $this>
     */
    public function receipt(): HasOne
    {
        return $this->hasOne(Receipt::class);
    }

    public function latestActiveSubmission(): ?CampaignObligationSubmission
    {
        return $this->submissions()
            ->where('status', CampaignObligationSubmission::STATUS_SUBMITTED)
            ->latest('submitted_at')
            ->first();
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => CampaignObligationStatusEnum::class,
            'verified_at' => 'datetime',
        ];
    }
}
