<?php

namespace App\Services;

use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use App\Models\User;
use App\Notifications\MembershipStatusNotification;

class MembershipReinstatementService
{
    /**
     * Lift a suspension, but only when neither a campaign contribution nor the
     * annual fee is still owed past its deadline.
     */
    public function reinstateIfSettled(MemberProfile $profile, User $admin, string $reason): bool
    {
        if ($profile->membership_status !== MembershipStatusEnum::SUSPENDED) {
            return false;
        }

        $cutoff = now()->subDays(MemberProfile::suspensionGraceDays());

        if ($profile->campaignObligations()->pastDue($cutoff)->exists()
            || $profile->joiningFeeObligation()->first()?->isPastDue()) {
            return false;
        }

        $profile->update([
            'membership_status' => MembershipStatusEnum::APPROVED,
            // Members added from before this system never had a probation.
            'eligibility_status' => $profile->probation_end_date === null
                ? EligibilityStatusEnum::ELIGIBLE
                : EligibilityStatusEnum::PROBATIONARY,
            'suspended_at' => null,
            'suspension_reason' => null,
        ]);

        MembershipEvent::create([
            'member_profile_id' => $profile->id,
            'type' => MembershipEvent::TYPE_REINSTATED,
            'actor_id' => $admin->id,
            'reason' => $reason,
            'note' => null,
            'reapply_after' => null,
        ]);

        $profile->user->notify(new MembershipStatusNotification(MembershipStatusNotification::REINSTATED));

        return true;
    }
}
