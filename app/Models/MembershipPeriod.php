<?php

namespace App\Models;

use Database\Factories\MembershipPeriodFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One stretch of membership. Coming back after removal starts a new one, so
 * earlier joining dates are not lost.
 */
#[Fillable([
    'member_profile_id', 'membership_number', 'source', 'registered_at',
    'fee_paid_at', 'joined_at', 'ended_at', 'end_reason',
])]
class MembershipPeriod extends Model
{
    /** @use HasFactory<MembershipPeriodFactory> */
    use HasFactory;

    public const SOURCE_APPLICATION = 'application';

    public const SOURCE_EXISTING = 'existing';

    public const SOURCE_RESTORED = 'restored';

    /**
     * @return BelongsTo<MemberProfile, $this>
     */
    public function memberProfile(): BelongsTo
    {
        return $this->belongsTo(MemberProfile::class);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'registered_at' => 'date',
            'fee_paid_at' => 'date',
            'joined_at' => 'date',
            'ended_at' => 'date',
        ];
    }
}
