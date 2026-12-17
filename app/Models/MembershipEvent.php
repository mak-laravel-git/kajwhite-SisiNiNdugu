<?php

namespace App\Models;

use Database\Factories\MembershipEventFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Append-only membership lifecycle audit row (eligible / removed).
 */
#[Fillable([
    'member_profile_id', 'type', 'actor_id', 'reason', 'note', 'reapply_after',
    'probation_start_date', 'probation_end_date',
])]
class MembershipEvent extends Model
{
    /** @use HasFactory<MembershipEventFactory> */
    use HasFactory;

    public const UPDATED_AT = null;

    public const TYPE_ELIGIBLE = 'eligible';

    public const TYPE_REMOVED = 'removed';

    public const TYPE_SUSPENDED = 'suspended';

    public const TYPE_PROBATION_RESTARTED = 'probation_restarted';

    public const TYPE_REINSTATED = 'reinstated';

    public const TYPE_REAPPLIED = 'reapplied';

    public const TYPE_TERMINATED = 'terminated';

    public const TYPE_EXISTING_MEMBER_ADDED = 'existing_member_added';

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
    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'reapply_after' => 'datetime',
            'probation_start_date' => 'date',
            'probation_end_date' => 'date',
            'created_at' => 'datetime',
        ];
    }
}
