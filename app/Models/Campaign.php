<?php

namespace App\Models;

use App\Enums\CampaignCollectionMethodEnum;
use App\Enums\CampaignStatusEnum;
use App\Enums\CampaignVisibilityEnum;
use Carbon\CarbonInterface;
use Database\Factories\CampaignFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'claim_id', 'title', 'deceased_name', 'public_description', 'private_notes',
    'goal_amount_cents', 'amount_per_member_cents', 'date_of_loss', 'announcement_at', 'due_at',
    'expected_contributors', 'collection_method', 'authorized_destination',
    'visibility', 'status', 'created_by',
])]
class Campaign extends Model
{
    /** @use HasFactory<CampaignFactory> */
    use HasFactory;

    public const DEFAULT_AMOUNT_CENTS = 2000;

    /**
     * @return BelongsTo<Claim, $this>
     */
    public function claim(): BelongsTo
    {
        return $this->belongsTo(Claim::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return HasMany<CampaignObligation, $this>
     */
    public function obligations(): HasMany
    {
        return $this->hasMany(CampaignObligation::class);
    }

    /**
     * @return HasMany<CampaignRevision, $this>
     */
    public function revisions(): HasMany
    {
        return $this->hasMany(CampaignRevision::class);
    }

    /**
     * @return HasOne<FundDistribution, $this>
     */
    public function fundDistribution(): HasOne
    {
        return $this->hasOne(FundDistribution::class);
    }

    /** Each member's share of the goal, rounded up to the next cent. */
    public static function shareCents(int $goalCents, int $contributors): int
    {
        return intdiv($goalCents + max(1, $contributors) - 1, max(1, $contributors));
    }

    public static function deadlineDays(): int
    {
        return max(1, (int) config('snn.campaign_deadline_days', 7));
    }

    /**
     * The deadline runs to the end of its last day, so a payment made on that
     * day is on time.
     */
    public static function dueAtFor(CarbonInterface $announcementAt): CarbonInterface
    {
        return $announcementAt->copy()->addDays(self::deadlineDays())->endOfDay()->startOfSecond();
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => CampaignStatusEnum::class,
            'visibility' => CampaignVisibilityEnum::class,
            'collection_method' => CampaignCollectionMethodEnum::class,
            'date_of_loss' => 'date',
            'announcement_at' => 'datetime',
            'due_at' => 'datetime',
        ];
    }
}
