<?php

namespace App\Models;

use App\Enums\JoiningFeeStatusEnum;
use Database\Factories\JoiningFeeObligationFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'member_profile_id', 'amount_cents', 'status', 'exemption_reason',
    'rejection_reason', 'verified_by', 'verified_at',
])]
class JoiningFeeObligation extends Model
{
    /** @use HasFactory<JoiningFeeObligationFactory> */
    use HasFactory;

    public const AMOUNT_CENTS = 2000;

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
     * @return HasMany<JoiningFeeSubmission, $this>
     */
    public function submissions(): HasMany
    {
        return $this->hasMany(JoiningFeeSubmission::class);
    }

    public function latestActiveSubmission(): ?JoiningFeeSubmission
    {
        return $this->submissions()
            ->where('status', 'submitted')
            ->latest('submitted_at')
            ->first();
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => JoiningFeeStatusEnum::class,
            'verified_at' => 'datetime',
        ];
    }
}
