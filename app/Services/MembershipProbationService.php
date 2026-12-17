<?php

namespace App\Services;

use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use App\Models\User;
use App\Notifications\MembershipStatusNotification;
use Carbon\CarbonInterface;

/**
 * Probation periods. Every one that starts is also written to the membership
 * events, so earlier periods are not lost when a new one replaces them.
 */
class MembershipProbationService
{
    /**
     * @return array{probation_start_date: CarbonInterface, probation_end_date: CarbonInterface}
     */
    public function period(CarbonInterface $from): array
    {
        $start = $from->copy()->startOfDay();

        return [
            'probation_start_date' => $start,
            'probation_end_date' => $start->copy()->addDays(MemberProfile::probationDays()),
        ];
    }

    /**
     * A late payment starts probation again from the day it was paid. A
     * suspension is not lifted here.
     */
    public function restart(MemberProfile $profile, User $admin, CarbonInterface $paidOn, string $reason): void
    {
        // Verifying an older payment must never shorten a newer probation.
        $current = $profile->probation_start_date;
        $from = $current !== null && $current->gt($paidOn) ? $current : $paidOn;

        $profile->update([
            ...$this->period($from),
            ...$profile->membership_status === MembershipStatusEnum::APPROVED
                ? ['eligibility_status' => EligibilityStatusEnum::PROBATIONARY]
                : [],
        ]);

        $this->record($profile, MembershipEvent::TYPE_PROBATION_RESTARTED, $admin, $reason);
        $profile->user->notify(new MembershipStatusNotification(MembershipStatusNotification::PROBATION_RESTARTED));
    }

    /**
     * Write a membership event that carries the probation now on the profile.
     */
    public function record(MemberProfile $profile, string $type, User $admin, string $reason): void
    {
        MembershipEvent::create([
            'member_profile_id' => $profile->id,
            'type' => $type,
            'actor_id' => $admin->id,
            'reason' => $reason,
            'note' => null,
            'reapply_after' => null,
            'probation_start_date' => $profile->probation_start_date,
            'probation_end_date' => $profile->probation_end_date,
        ]);
    }
}
