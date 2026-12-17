<?php

namespace App\Services;

use App\Enums\EligibilityStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\MemberProfile;
use App\Models\MembershipPeriod;
use App\Models\User;
use App\Notifications\MembershipStatusNotification;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class MembershipApprovalService
{
    public function __construct(private MembershipProbationService $probation) {}

    /**
     * The membership number the next approved application will receive.
     */
    public function nextMembershipNumber(): int
    {
        return ((int) MemberProfile::max('membership_number')) + 1;
    }

    /**
     * Approve a pending application after joining fee verification: assign the
     * next sequential membership number and start probation from the
     * approval date. Returns false when the application is no longer pending.
     */
    public function approve(MemberProfile $profile, User $admin, ?string $notes = null): bool
    {
        try {
            return $this->performApproval($profile, $admin, $notes);
        } catch (UniqueConstraintViolationException) {
            return $this->performApproval($profile, $admin, $notes);
        }
    }

    /**
     * Reject a pending application. Returns false when it was already reviewed.
     */
    public function reject(MemberProfile $profile, User $admin, ?string $notes = null): bool
    {
        return DB::transaction(function () use ($profile, $admin, $notes): bool {
            $locked = $this->lockPending($profile);

            if ($locked === null) {
                return false;
            }

            // A rejected reapplication goes back to removed, so they can try again.
            $reapplication = $locked->removed_at !== null;

            $locked->update([
                'membership_status' => $reapplication ? MembershipStatusEnum::REMOVED : MembershipStatusEnum::REJECTED,
                'eligibility_status' => $reapplication ? EligibilityStatusEnum::NOT_ELIGIBLE : EligibilityStatusEnum::NONE,
                'rejected_at' => now(),
                'rejection_reason' => $notes ?: 'Application did not meet eligibility criteria at this time.',
                'admin_notes' => $notes ?: $locked->admin_notes,
                'reviewed_by' => $admin->id,
            ]);

            $this->recordActivity($admin, 'Rejected application', $locked->user->name);
            $locked->user->notify(new MembershipStatusNotification(MembershipStatusNotification::REJECTED));

            return true;
        });
    }

    /**
     * Record a request for more information from the applicant.
     */
    public function requestInfo(MemberProfile $profile, User $admin, string $notes): void
    {
        DB::transaction(function () use ($profile, $admin, $notes): void {
            $profile->update([
                'admin_notes' => 'Info requested: '.$notes,
                'reviewed_by' => $admin->id,
            ]);

            $this->recordActivity($admin, 'Requested more information', $profile->user->name);
            $profile->user->notify(new MembershipStatusNotification(MembershipStatusNotification::INFO_REQUESTED, $notes));
        });
    }

    private function performApproval(MemberProfile $profile, User $admin, ?string $notes): bool
    {
        return DB::transaction(function () use ($profile, $admin, $notes): bool {
            $locked = $this->lockPending($profile);

            if ($locked === null) {
                return false;
            }

            $locked->loadMissing('joiningFeeObligation.submissions');
            $fee = $locked->joiningFeeObligation;

            if ($fee === null || $fee->status !== JoiningFeeStatusEnum::VERIFIED) {
                throw ValidationException::withMessages([
                    'joiningFee' => 'Verify the membership fee payment before approving this application.',
                ]);
            }

            $paidAt = $fee->latestActiveSubmission()?->paid_at;

            if ($paidAt === null) {
                throw ValidationException::withMessages([
                    'joiningFee' => 'A verified membership fee must include the payment date.',
                ]);
            }

            $highest = MemberProfile::query()
                ->whereNotNull('membership_number')
                ->orderByDesc('membership_number')
                ->lockForUpdate()
                ->value('membership_number');

            // A reapplying member keeps their number.
            $number = $locked->membership_number ?? ((int) $highest) + 1;

            $locked->update([
                'membership_status' => MembershipStatusEnum::APPROVED,
                'eligibility_status' => EligibilityStatusEnum::PROBATIONARY,
                'membership_number' => $number,
                'approved_at' => now(),
                // Probation is counted from the approval date.
                ...$this->probation->period(now()),
                'reviewed_by' => $admin->id,
                'admin_notes' => $notes !== null && $notes !== '' ? $notes : $locked->admin_notes,
                'rejected_at' => null,
                'rejection_reason' => null,
                'removed_at' => null,
                'removal_reason' => null,
                'reapplication_eligible_at' => null,
            ]);

            app(MembershipPeriodService::class)->open($locked, MembershipPeriod::SOURCE_APPLICATION, $paidAt);

            $this->recordActivity($admin, 'Approved membership application', "{$locked->user->name} (#{$number})");
            $locked->user->notify(new MembershipStatusNotification(MembershipStatusNotification::APPROVED));

            return true;
        });
    }

    private function lockPending(MemberProfile $profile): ?MemberProfile
    {
        $locked = MemberProfile::query()->whereKey($profile->getKey())->lockForUpdate()->first();

        return $locked?->membership_status === MembershipStatusEnum::PENDING_APPROVAL ? $locked : null;
    }

    private function recordActivity(User $admin, string $action, string $target): void
    {
        AdminActivity::create(['admin_id' => $admin->id, 'action' => $action, 'target' => $target]);
    }
}
