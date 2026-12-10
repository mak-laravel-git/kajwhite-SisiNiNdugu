<?php

namespace App\Models;

use App\Enums\MemberStatusEnum;
use Database\Factories\MemberProfileFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'user_id', 'phone', 'country', 'state', 'city', 'membership_number',
    'status', 'applied_at', 'accepted_privacy_at', 'accepted_terms_at',
    'approved_at', 'probation_start_date', 'probation_end_date',
    'rejected_at', 'rejection_reason', 'removed_at', 'removal_reason',
    'reapplication_eligible_at', 'admin_notes', 'reviewed_by',
])]
class MemberProfile extends Model
{
    /** @use HasFactory<MemberProfileFactory> */
    use HasFactory;

    /** Length of the probationary period after approval (master context: 90 days). */
    public const PROBATION_DAYS = 90;

    /** Wait after removal before reapplying (master context: 90 days). */
    public const REAPPLICATION_WAIT_DAYS = 90;

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    /**
     * @return HasOne<NextOfKin, $this>
     */
    public function nextOfKin(): HasOne
    {
        return $this->hasOne(NextOfKin::class);
    }

    /**
     * @return HasMany<Claim, $this>
     */
    public function claims(): HasMany
    {
        return $this->hasMany(Claim::class);
    }

    /**
     * @return HasMany<FamilyMember, $this>
     */
    public function familyMembers(): HasMany
    {
        return $this->hasMany(FamilyMember::class);
    }

    /**
     * @return HasMany<MembershipEvent, $this>
     */
    public function membershipEvents(): HasMany
    {
        return $this->hasMany(MembershipEvent::class);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => MemberStatusEnum::class,
            'applied_at' => 'datetime',
            'accepted_privacy_at' => 'datetime',
            'accepted_terms_at' => 'datetime',
            'approved_at' => 'datetime',
            'probation_start_date' => 'datetime',
            'probation_end_date' => 'datetime',
            'rejected_at' => 'datetime',
            'removed_at' => 'datetime',
            'reapplication_eligible_at' => 'datetime',
        ];
    }
}
