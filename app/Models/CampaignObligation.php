<?php

namespace App\Models;

use App\Enums\CampaignObligationStatusEnum;
use Carbon\CarbonInterface;
use Database\Factories\CampaignObligationFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'campaign_id', 'member_profile_id', 'amount_due_cents', 'status',
    'verified_by', 'verified_at', 'rejection_reason', 'last_reminded_at',
    'due_soon_reminded_at', 'overdue_reminded_at',
])]
class CampaignObligation extends Model
{
    /** @use HasFactory<CampaignObligationFactory> */
    use HasFactory;

    /**
     * Statuses where the member still owes money. A submitted payment is
     * awaiting verification, so it is not counted as owed.
     *
     * @return list<CampaignObligationStatusEnum>
     */
    public static function owedStatuses(): array
    {
        return [
            CampaignObligationStatusEnum::Unpaid,
            CampaignObligationStatusEnum::Rejected,
            CampaignObligationStatusEnum::Overdue,
        ];
    }

    /**
     * @param  Builder<CampaignObligation>  $query
     */
    #[Scope]
    protected function owed(Builder $query): void
    {
        $query->whereIn('status', self::owedStatuses());
    }

    /**
     * Owed obligations whose campaign deadline has passed.
     *
     * @param  Builder<CampaignObligation>  $query
     */
    #[Scope]
    protected function pastDue(Builder $query, ?CarbonInterface $asOf = null): void
    {
        $query->whereIn('status', self::owedStatuses())
            ->whereHas('campaign', function (Builder $campaign) use ($asOf): void {
                $campaign->whereNotNull('due_at')->where('due_at', '<=', $asOf ?? now());
            });
    }

    /**
     * Whole days past the deadline for money still owed, 0 otherwise.
     */
    public function daysOverdue(): int
    {
        $dueAt = $this->campaign?->due_at;

        if ($dueAt === null || ! in_array($this->status, self::owedStatuses(), true) || $dueAt->isFuture()) {
            return 0;
        }

        return max(1, (int) $dueAt->copy()->startOfDay()->diffInDays(now()->startOfDay()));
    }

    /**
     * Something is still owed and no reminder has gone out today.
     */
    public function canBeReminded(): bool
    {
        return in_array($this->status, self::owedStatuses(), true)
            && ! ($this->last_reminded_at?->isToday() ?? false);
    }

    /**
     * The date the member gets suspended if this stays unpaid.
     */
    public function suspendsOn(): ?CarbonInterface
    {
        return $this->campaign?->due_at?->copy()->addDays(MemberProfile::suspensionGraceDays());
    }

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
     * @return HasMany<CampaignObligationReview, $this>
     */
    public function reviews(): HasMany
    {
        return $this->hasMany(CampaignObligationReview::class);
    }

    /**
     * Who verified or rejected payments here, oldest first. Payments verified
     * before reviews were recorded were all verified by an admin.
     *
     * @return list<array{action: string, role: string, name: string, at: string|null, reason: string|null}>
     */
    public function reviewHistory(): array
    {
        $this->loadMissing(['reviews.reviewer', 'verifier']);

        $history = $this->reviews->sortBy('id')->map(fn (CampaignObligationReview $review): array => [
            'action' => $review->action,
            'role' => $review->reviewer_role,
            'name' => $review->reviewer?->name ?? 'Former user',
            'at' => $review->created_at?->toIso8601String(),
            'reason' => $review->reason,
        ])->values()->all();

        if ($history === [] && $this->verified_at !== null) {
            $history[] = [
                'action' => CampaignObligationReview::ACTION_VERIFIED,
                'role' => CampaignObligationReview::ROLE_ADMIN,
                'name' => $this->verifier?->name ?? 'Former user',
                'at' => $this->verified_at->toIso8601String(),
                'reason' => null,
            ];
        }

        return $history;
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
            'last_reminded_at' => 'datetime',
            'due_soon_reminded_at' => 'datetime',
            'overdue_reminded_at' => 'datetime',
        ];
    }
}
