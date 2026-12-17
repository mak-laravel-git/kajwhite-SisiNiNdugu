<?php

namespace App\Services;

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\EligibilityStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use App\Models\User;
use App\Notifications\MembershipStatusNotification;

class MembershipReinstatementService
{
    public function __construct(private MembershipProbationService $probation) {}

    /**
     * Lift a suspension, but only when every outstanding due has been verified.
     */
    public function reinstateIfSettled(MemberProfile $profile, User $admin, string $reason): bool
    {
        if ($profile->membership_status !== MembershipStatusEnum::SUSPENDED || $this->hasOutstandingDues($profile)) {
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

        $this->probation->record($profile, MembershipEvent::TYPE_REINSTATED, $admin, $reason);

        $profile->user->notify(new MembershipStatusNotification(MembershipStatusNotification::REINSTATED));

        return true;
    }

    /**
     * A campaign contribution not yet paid, or a fee past its date. A payment
     * still waiting for verification counts as outstanding.
     */
    public function hasOutstandingDues(MemberProfile $profile): bool
    {
        return $this->hasUnpaidContributions($profile)
            || $profile->feeObligations()
                ->whereNotIn('status', [JoiningFeeStatusEnum::VERIFIED, JoiningFeeStatusEnum::EXEMPT])
                ->whereNotNull('due_date')
                ->whereDate('due_date', '<', today())
                ->exists();
    }

    public function hasUnpaidContributions(MemberProfile $profile): bool
    {
        return $profile->campaignObligations()
            ->whereIn('status', [
                ...CampaignObligation::owedStatuses(),
                CampaignObligationStatusEnum::Submitted,
            ])
            ->exists();
    }
}
