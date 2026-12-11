<?php

namespace App\Services;

use App\Enums\EligibilityStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\MemberProfile;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class MembershipApprovalService
{
    /**
     * The membership number the next approved application will receive.
     */
    public function nextMembershipNumber(): int
    {
        return ((int) MemberProfile::max('membership_number')) + 1;
    }

    /**
     * Approve a pending application after joining fee verification: assign the
     * next sequential membership number and start probation from the fee
     * payment date. Returns false when the application is no longer pending.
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

            $locked->update([
                'membership_status' => MembershipStatusEnum::REJECTED,
                'eligibility_status' => EligibilityStatusEnum::NONE,
                'rejected_at' => now(),
                'rejection_reason' => $notes ?: 'Application did not meet eligibility criteria at this time.',
                'admin_notes' => $notes ?: $locked->admin_notes,
                'reviewed_by' => $admin->id,
            ]);

            $this->recordActivity($admin, 'Rejected application', $locked->user->name);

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
                    'joiningFee' => 'Verify the joining fee payment before approving this application.',
                ]);
            }

            $paidAt = $fee->latestActiveSubmission()?->paid_at;

            if ($paidAt === null) {
                throw ValidationException::withMessages([
                    'joiningFee' => 'A verified joining fee must include the payment date.',
                ]);
            }

            $highest = MemberProfile::query()
                ->whereNotNull('membership_number')
                ->orderByDesc('membership_number')
                ->lockForUpdate()
                ->value('membership_number');

            $number = ((int) $highest) + 1;
            $probationStart = $paidAt->copy()->startOfDay();

            $locked->update([
                'membership_status' => MembershipStatusEnum::APPROVED,
                'eligibility_status' => EligibilityStatusEnum::PROBATIONARY,
                'membership_number' => $number,
                'approved_at' => now(),
                'probation_start_date' => $probationStart,
                'probation_end_date' => $probationStart->copy()->addDays(MemberProfile::probationDays()),
                'reviewed_by' => $admin->id,
                'admin_notes' => $notes !== null && $notes !== '' ? $notes : $locked->admin_notes,
            ]);

            $this->recordActivity($admin, 'Approved membership application', "{$locked->user->name} (#{$number})");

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
