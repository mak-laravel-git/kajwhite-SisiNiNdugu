<?php

namespace App\Models;

use App\Enums\JoiningFeeStatusEnum;
use Database\Factories\JoiningFeeObligationFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'member_profile_id', 'type', 'amount_cents', 'status', 'due_date', 'covers_until',
    'last_reminder_stage', 'exemption_reason',
    'rejection_reason', 'verified_by', 'verified_at',
])]
class JoiningFeeObligation extends Model
{
    /** @use HasFactory<JoiningFeeObligationFactory> */
    use HasFactory;

    /** The fee until the admin saves another amount. */
    public const AMOUNT_CENTS = 1000;

    /** The old one-time fee, kept for the history of earlier members. */
    public const TYPE_JOINING = 'joining';

    public const TYPE_ANNUAL = 'annual';

    /**
     * Fees still waiting for the member to pay.
     *
     * @param  Builder<JoiningFeeObligation>  $query
     */
    #[Scope]
    protected function owed(Builder $query): void
    {
        $query->whereIn('status', [JoiningFeeStatusEnum::UNPAID, JoiningFeeStatusEnum::REJECTED]);
    }

    /**
     * Owed fees whose due date has gone by. A payment waiting for
     * verification does not count.
     *
     * @param  Builder<JoiningFeeObligation>  $query
     */
    #[Scope]
    protected function pastDue(Builder $query): void
    {
        $query->owed()->whereNotNull('due_date')->whereDate('due_date', '<', today());
    }

    public function isPastDue(): bool
    {
        return in_array($this->status, [JoiningFeeStatusEnum::UNPAID, JoiningFeeStatusEnum::REJECTED], true)
            && $this->due_date !== null
            && $this->due_date->lt(today());
    }

    /** Neither paid nor waived yet. */
    public function isOpen(): bool
    {
        return ! in_array($this->status, [JoiningFeeStatusEnum::VERIFIED, JoiningFeeStatusEnum::EXEMPT], true);
    }

    public function label(): string
    {
        if ($this->type !== self::TYPE_ANNUAL) {
            return 'Joining Fee';
        }

        return 'Annual Membership Fee '.($this->due_date ?? $this->verified_at ?? $this->created_at ?? now())->year;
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
            'due_date' => 'date',
            'covers_until' => 'date',
        ];
    }
}
