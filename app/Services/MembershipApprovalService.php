<?php

namespace App\Services;

use App\Enums\MemberStatusEnum;
use App\Models\AdminActivity;
use App\Models\MemberProfile;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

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
     * Approve a pending application: assign the next sequential membership
     * number and start the probationary period. Returns false when the
     * application is no longer pending, so a double submit never assigns a
     * second number.
     */
    public function approve(MemberProfile $profile, User $admin, ?string $notes = null): bool
    {
        try {
            return $this->performApproval($profile, $admin, $notes);
        } catch (UniqueConstraintViolationException) {
            // A concurrent approval claimed the same number: retry once.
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
                'status' => MemberStatusEnum::REJECTED,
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

            $highest = MemberProfile::query()
                ->whereNotNull('membership_number')
                ->orderByDesc('membership_number')
                ->lockForUpdate()
                ->value('membership_number');

            $number = ((int) $highest) + 1;
            $now = now();

            $locked->update([
                'status' => MemberStatusEnum::PROBATIONARY,
                'membership_number' => $number,
                'approved_at' => $now,
                'probation_start_date' => $now,
                'probation_end_date' => $now->copy()->addDays(MemberProfile::PROBATION_DAYS),
                'reviewed_by' => $admin->id,
                'admin_notes' => $notes !== null && $notes !== '' ? $notes : $locked->admin_notes,
            ]);

            $this->recordActivity($admin, 'Approved membership application', "{$locked->user->name} (#{$number})");

            return true;
        });
    }

    /**
     * Reload the profile under a row lock; null when it is no longer pending.
     */
    private function lockPending(MemberProfile $profile): ?MemberProfile
    {
        $locked = MemberProfile::query()->whereKey($profile->getKey())->lockForUpdate()->first();

        return $locked?->status === MemberStatusEnum::PENDING_APPROVAL ? $locked : null;
    }

    private function recordActivity(User $admin, string $action, string $target): void
    {
        AdminActivity::create(['admin_id' => $admin->id, 'action' => $action, 'target' => $target]);
    }
}
