<?php

namespace App\Actions\Members;

use App\Enums\MemberStatusEnum;
use App\Models\AdminActivity;
use App\Models\MemberProfile;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

class ApproveApplication
{
    /**
     * Approve a pending application: assign the next sequential membership
     * number and start the probationary period. Returns false when the
     * application is no longer pending (already reviewed), so a double
     * submit never assigns a second number.
     */
    public function handle(MemberProfile $profile, User $admin, ?string $notes = null): bool
    {
        try {
            return $this->approve($profile, $admin, $notes);
        } catch (UniqueConstraintViolationException) {
            // A concurrent approval claimed the same number: retry once.
            return $this->approve($profile, $admin, $notes);
        }
    }

    private function approve(MemberProfile $profile, User $admin, ?string $notes): bool
    {
        return DB::transaction(function () use ($profile, $admin, $notes): bool {
            $locked = MemberProfile::query()->whereKey($profile->getKey())->lockForUpdate()->first();

            if ($locked === null || $locked->status !== MemberStatusEnum::PENDING_APPROVAL) {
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

            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Approved membership application',
                'target' => "{$locked->user->name} (#{$number})",
            ]);

            return true;
        });
    }
}
