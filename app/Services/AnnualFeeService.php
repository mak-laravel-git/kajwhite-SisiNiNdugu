<?php

namespace App\Services;

use App\Enums\EligibilityStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\JoiningFeeObligation;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use App\Notifications\AnnualFeeReminderNotification;
use App\Notifications\MembershipStatusNotification;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;

/**
 * The yearly life of the membership fee: issue it, remind, suspend.
 *
 * A member who joined under the annual fee pays again by the end of the month
 * before their joining anniversary. Everyone who was already a member pays by
 * 31 January each year.
 */
class AnnualFeeService
{
    public const REASON_OVERDUE_FEE = 'overdue_annual_fee';

    public const REASON_UNPAID_REMOVAL = 'unpaid_annual_fee';

    /** Days after the due date at which an unpaid member is removed for good. */
    public const REMOVAL_AFTER_DAYS = 30;

    /** Days before removal on which the last warning goes out. */
    public const REMOVAL_WARNING_DAYS = 7;

    /** Days before the due date on which the fee opens and reminders go out. */
    public const REMINDER_STAGES = [30, 7, 1];

    /** A fee that is issued late still gives this many days to pay. */
    private const MINIMUM_NOTICE_DAYS = 7;

    public function __construct(private SettingsService $settings) {}

    /**
     * Safe to run any number of times a day.
     *
     * @return array{issued: int, reminded: int, suspended: int, removed: int}
     */
    public function run(bool $dryRun = false): array
    {
        return [
            'issued' => $this->issueDueFees($dryRun),
            'reminded' => $this->sendReminders($dryRun) + $this->sendRemovalWarnings($dryRun),
            'suspended' => $this->suspendOverdue($dryRun),
            'removed' => $this->removeOverdue($dryRun),
        ];
    }

    private function issueDueFees(bool $dryRun): int
    {
        $today = Date::today();
        $amountCents = $this->settings->membershipFeeCents();
        $issued = 0;

        MemberProfile::query()
            ->whereIn('membership_status', [MembershipStatusEnum::APPROVED, MembershipStatusEnum::SUSPENDED])
            ->with('joiningFeeObligation')
            ->chunkById(200, function ($profiles) use ($today, $amountCents, $dryRun, &$issued): void {
                foreach ($profiles as $profile) {
                    $dueDate = $this->nextDueDate($profile->joiningFeeObligation, $today);

                    if ($dueDate === null || $today->lt($dueDate->copy()->subDays(self::REMINDER_STAGES[0]))) {
                        continue;
                    }

                    if (! $dryRun) {
                        JoiningFeeObligation::create([
                            'member_profile_id' => $profile->id,
                            'type' => JoiningFeeObligation::TYPE_ANNUAL,
                            'amount_cents' => $amountCents,
                            'status' => JoiningFeeStatusEnum::UNPAID,
                            'due_date' => $dueDate,
                        ]);
                    }

                    $issued++;
                }
            });

        return $issued;
    }

    /**
     * When the next fee falls due, or null while the current one is still open.
     */
    private function nextDueDate(?JoiningFeeObligation $current, CarbonInterface $today): ?CarbonInterface
    {
        if ($current !== null && $current->isOpen()) {
            return null;
        }

        if ($current?->covers_until === null) {
            $january = $today->copy()->setDate($today->year, 1, 31);

            return $today->gt($january) ? $january->addYear() : $january;
        }

        return $current->covers_until->lt($today)
            ? $today->copy()->addDays(self::MINIMUM_NOTICE_DAYS)
            : $current->covers_until->copy();
    }

    private function sendReminders(bool $dryRun): int
    {
        $today = Date::today();
        $reminded = 0;

        JoiningFeeObligation::query()
            ->owed()
            ->whereNotNull('due_date')
            ->whereDate('due_date', '>=', $today)
            ->whereDate('due_date', '<=', $today->copy()->addDays(self::REMINDER_STAGES[0]))
            ->whereHas('memberProfile', fn ($profile) => $profile->whereIn('membership_status', [
                MembershipStatusEnum::APPROVED,
                MembershipStatusEnum::SUSPENDED,
            ]))
            ->with('memberProfile.user')
            ->chunkById(200, function ($fees) use ($today, $dryRun, &$reminded): void {
                foreach ($fees as $fee) {
                    $daysLeft = (int) $today->diffInDays($fee->due_date);
                    $stage = collect(self::REMINDER_STAGES)->filter(fn (int $days): bool => $daysLeft <= $days)->min();

                    if ($stage === null || ($fee->last_reminder_stage !== null && $stage >= $fee->last_reminder_stage)) {
                        continue;
                    }

                    if (! $dryRun) {
                        $fee->update(['last_reminder_stage' => $stage]);
                        $fee->memberProfile->user->notify(new AnnualFeeReminderNotification($fee));
                    }

                    $reminded++;
                }
            });

        return $reminded;
    }

    private function sendRemovalWarnings(bool $dryRun): int
    {
        $today = Date::today();
        $warned = 0;

        JoiningFeeObligation::query()
            ->owed()
            ->whereDate('due_date', '<=', $today->copy()->subDays(self::REMOVAL_AFTER_DAYS - self::REMOVAL_WARNING_DAYS))
            ->whereDate('due_date', '>', $today->copy()->subDays(self::REMOVAL_AFTER_DAYS))
            ->where(fn ($query) => $query->whereNull('last_reminder_stage')->orWhere('last_reminder_stage', '>', 0))
            ->whereHas('memberProfile', fn ($profile) => $profile->whereIn('membership_status', [
                MembershipStatusEnum::APPROVED,
                MembershipStatusEnum::SUSPENDED,
            ]))
            ->with('memberProfile.user')
            ->chunkById(200, function ($fees) use ($dryRun, &$warned): void {
                foreach ($fees as $fee) {
                    if (! $dryRun) {
                        $fee->update(['last_reminder_stage' => 0]);
                        $fee->memberProfile->user->notify(new AnnualFeeReminderNotification($fee, beforeRemoval: true));
                    }

                    $warned++;
                }
            });

        return $warned;
    }

    private function removeOverdue(bool $dryRun): int
    {
        $cutoff = Date::today()->subDays(self::REMOVAL_AFTER_DAYS);

        $profiles = MemberProfile::query()
            ->with('user')
            ->whereIn('membership_status', [MembershipStatusEnum::APPROVED, MembershipStatusEnum::SUSPENDED])
            ->whereHas('feeObligations', fn ($fee) => $fee->owed()->whereDate('due_date', '<=', $cutoff))
            ->orderBy('id')
            ->get();

        if ($dryRun) {
            return $profiles->count();
        }

        return $profiles->filter(fn (MemberProfile $profile): bool => $this->remove($profile, $cutoff))->count();
    }

    /**
     * The record stays; only an admin can bring the member back.
     */
    private function remove(MemberProfile $profile, CarbonInterface $cutoff): bool
    {
        return (bool) DB::transaction(function () use ($profile, $cutoff): bool {
            $locked = MemberProfile::query()->whereKey($profile->getKey())->lockForUpdate()->first();

            if ($locked === null
                || ! in_array($locked->membership_status, [MembershipStatusEnum::APPROVED, MembershipStatusEnum::SUSPENDED], true)
                || ! $locked->feeObligations()->owed()->whereDate('due_date', '<=', $cutoff)->exists()) {
                return false;
            }

            $locked->update([
                'membership_status' => MembershipStatusEnum::TERMINATED,
                'eligibility_status' => EligibilityStatusEnum::NOT_ELIGIBLE,
                'removed_at' => now(),
                'removal_reason' => self::REASON_UNPAID_REMOVAL,
                'reapplication_eligible_at' => null,
            ]);

            app(MembershipPeriodService::class)->close($locked, self::REASON_UNPAID_REMOVAL);

            MembershipEvent::create([
                'member_profile_id' => $locked->id,
                'type' => MembershipEvent::TYPE_TERMINATED,
                'actor_id' => null,
                'reason' => self::REASON_UNPAID_REMOVAL,
                'note' => null,
                'reapply_after' => null,
            ]);

            AdminActivity::create([
                'admin_id' => null,
                'action' => 'Permanently removed member for unpaid annual fee',
                'target' => $locked->user->name,
            ]);

            $locked->user->notify(new MembershipStatusNotification(MembershipStatusNotification::REMOVED_FOR_FEE));

            return true;
        });
    }

    private function suspendOverdue(bool $dryRun): int
    {
        $profiles = MemberProfile::query()
            ->with('user')
            ->where('membership_status', MembershipStatusEnum::APPROVED)
            ->whereHas('joiningFeeObligation', fn ($fee) => $fee->pastDue())
            ->orderBy('id')
            ->get();

        if ($dryRun) {
            return $profiles->count();
        }

        return $profiles->filter(fn (MemberProfile $profile): bool => $this->suspend($profile))->count();
    }

    private function suspend(MemberProfile $profile): bool
    {
        return (bool) DB::transaction(function () use ($profile): bool {
            $locked = MemberProfile::query()->whereKey($profile->getKey())->lockForUpdate()->first();

            if ($locked === null
                || $locked->membership_status !== MembershipStatusEnum::APPROVED
                || ! $locked->joiningFeeObligation?->isPastDue()) {
                return false;
            }

            $locked->update([
                'membership_status' => MembershipStatusEnum::SUSPENDED,
                'eligibility_status' => EligibilityStatusEnum::NOT_ELIGIBLE,
                'suspended_at' => now(),
                'suspension_reason' => self::REASON_OVERDUE_FEE,
            ]);

            MembershipEvent::create([
                'member_profile_id' => $locked->id,
                'type' => MembershipEvent::TYPE_SUSPENDED,
                'actor_id' => null,
                'reason' => self::REASON_OVERDUE_FEE,
                'note' => null,
                'reapply_after' => null,
            ]);

            AdminActivity::create([
                'admin_id' => null,
                'action' => 'Suspended member for unpaid annual fee',
                'target' => $locked->user->name,
            ]);

            $removesOn = $locked->joiningFeeObligation->due_date->copy()->addDays(self::REMOVAL_AFTER_DAYS);

            $locked->user->notify(new MembershipStatusNotification(
                MembershipStatusNotification::SUSPENDED,
                __('If the annual fee stays unpaid, your membership is permanently removed on :date.', [
                    'date' => $removesOn->toFormattedDateString(),
                ]),
            ));

            return true;
        });
    }
}
