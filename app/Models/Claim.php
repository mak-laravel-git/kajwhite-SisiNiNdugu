<?php

namespace App\Models;

use App\Enums\ClaimRelationshipEnum;
use App\Enums\ClaimStatusEnum;
use Database\Factories\ClaimFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'reference', 'member_profile_id', 'created_by', 'deceased_name', 'relationship',
    'date_of_death', 'description', 'next_of_kin_name', 'next_of_kin_phone',
    'status', 'admin_notes', 'reviewed_by', 'reviewed_at', 'submitted_at',
])]
class Claim extends Model
{
    /** @use HasFactory<ClaimFactory> */
    use HasFactory;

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
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    /**
     * @return HasMany<ClaimDocument, $this>
     */
    public function documents(): HasMany
    {
        return $this->hasMany(ClaimDocument::class);
    }

    /**
     * @return HasMany<ClaimEvent, $this>
     */
    public function events(): HasMany
    {
        return $this->hasMany(ClaimEvent::class)->orderBy('id');
    }

    /**
     * @return HasOne<Campaign, $this>
     */
    public function campaign(): HasOne
    {
        return $this->hasOne(Campaign::class);
    }

    /**
     * @return HasOne<ClaimPaymentDetail, $this>
     */
    public function paymentDetail(): HasOne
    {
        return $this->hasOne(ClaimPaymentDetail::class);
    }

    /**
     * @return HasMany<FundDistribution, $this>
     */
    public function fundDistributions(): HasMany
    {
        return $this->hasMany(FundDistribution::class);
    }

    /**
     * Where a claim reference is built from its id: SNN-CL-0001.
     */
    public static function referenceFor(int $id): string
    {
        return 'SNN-CL-'.str_pad((string) $id, 4, '0', STR_PAD_LEFT);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => ClaimStatusEnum::class,
            'relationship' => ClaimRelationshipEnum::class,
            'date_of_death' => 'date',
            'reviewed_at' => 'datetime',
            'submitted_at' => 'datetime',
        ];
    }
}
