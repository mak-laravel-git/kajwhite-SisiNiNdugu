<?php

namespace App\Models;

use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use Database\Factories\MemberProfileFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'user_id', 'phone', 'country', 'state', 'city', 'membership_number',
    'membership_status', 'eligibility_status',
    'applied_at', 'accepted_privacy_at', 'accepted_terms_at',
    'approved_at', 'probation_start_date', 'probation_end_date',
    'rejected_at', 'rejection_reason', 'removed_at', 'removal_reason',
    'reapplication_eligible_at', 'suspended_at', 'suspension_reason',
    'admin_notes', 'reviewed_by',
])]
class MemberProfile extends Model
{
    /** @use HasFactory<MemberProfileFactory> */
    use HasFactory;

    /**
     * Length of the probationary period from joining-fee payment date.
     * Override with SNN_PROBATION_DAYS (default 90).
     */
    public static function probationDays(): int
    {
        return max(1, (int) config('snn.probation_days', 90));
    }

    /**
     * Wait after removal before reapplying.
     * Override with SNN_REAPPLICATION_WAIT_DAYS (default 90).
     */
    public static function reapplicationWaitDays(): int
    {
        return max(1, (int) config('snn.reapplication_wait_days', 90));
    }

    /**
     * Days after campaign due_at before suspending for unpaid obligations.
     * Override with SNN_SUSPENSION_GRACE_DAYS (default 7).
     */
    public static function suspensionGraceDays(): int
    {
        return max(0, (int) config('snn.suspension_grace_days', 7));
    }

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
     * @return HasOne<JoiningFeeObligation, $this>
     */
    public function joiningFeeObligation(): HasOne
    {
        return $this->hasOne(JoiningFeeObligation::class);
    }

    /**
     * @return HasMany<MembershipChangeRequest, $this>
     */
    public function changeRequests(): HasMany
    {
        return $this->hasMany(MembershipChangeRequest::class);
    }

    /**
     * @return HasMany<CampaignObligation, $this>
     */
    public function campaignObligations(): HasMany
    {
        return $this->hasMany(CampaignObligation::class);
    }

    /**
     * @return HasMany<Receipt, $this>
     */
    public function receipts(): HasMany
    {
        return $this->hasMany(Receipt::class);
    }

    /**
     * @return HasMany<FundDistribution, $this>
     */
    public function fundDistributions(): HasMany
    {
        return $this->hasMany(FundDistribution::class, 'recipient_member_profile_id');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'membership_status' => MembershipStatusEnum::class,
            'eligibility_status' => EligibilityStatusEnum::class,
            'applied_at' => 'datetime',
            'accepted_privacy_at' => 'datetime',
            'accepted_terms_at' => 'datetime',
            'approved_at' => 'datetime',
            'probation_start_date' => 'datetime',
            'probation_end_date' => 'datetime',
            'rejected_at' => 'datetime',
            'removed_at' => 'datetime',
            'reapplication_eligible_at' => 'datetime',
            'suspended_at' => 'datetime',
        ];
    }
}
