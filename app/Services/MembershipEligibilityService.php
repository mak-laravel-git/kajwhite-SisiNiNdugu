<?php

namespace App\Services;

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use App\Models\User;
use App\Notifications\MembershipStatusNotification;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class MembershipEligibilityService
{
    public const PER_PAGE = 12;

    public const FILTER_PROBATIONARY = 'probationary';

    public const FILTER_REMOVED = 'removed';

    /**
     * Whether all campaign contribution obligations are paid.
     * Submitted / unpaid / rejected / overdue count as incomplete.
     */
    public function requiredContributionsComplete(MemberProfile $profile): ?bool
    {
        $incomplete = CampaignObligation::query()
            ->where('member_profile_id', $profile->id)
            ->whereIn('status', [
                CampaignObligationStatusEnum::Unpaid,
                CampaignObligationStatusEnum::Submitted,
                CampaignObligationStatusEnum::Rejected,
                CampaignObligationStatusEnum::Overdue,
            ])
            ->exists();

        return ! $incomplete;
    }

    /**
     * Probationary members for eligibility review, or removed members for the
     * reapply tab. Probationary rows with an ended probation come first.
     *
     * @return LengthAwarePaginator<int, MemberProfile>
     */
    public function dueForReview(string $search = '', string $filter = self::FILTER_PROBATIONARY): LengthAwarePaginator
    {
        $filter = in_array($filter, [self::FILTER_PROBATIONARY, self::FILTER_REMOVED], true)
            ? $filter
            : self::FILTER_PROBATIONARY;

        $query = MemberProfile::query()
            ->with('user')
            ->when(
                $filter === self::FILTER_REMOVED,
                fn (Builder $query) => $query->where('membership_status', MembershipStatusEnum::REMOVED),
                fn (Builder $query) => $query->where('eligibility_status', EligibilityStatusEnum::PROBATIONARY),
            )
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->where('membership_number', $search)
                        ->orWhereHas('user', function (Builder $query) use ($search): void {
                            $query->where('name', 'like', "%{$search}%")
                                ->orWhere('email', 'like', "%{$search}%");
                        });
                });
            });

        if ($filter === self::FILTER_REMOVED) {
            $query->latest('removed_at');
        } else {
            $endOfToday = now()->endOfDay()->toDateTimeString();
            $query->orderByRaw('case when probation_end_date is not null and probation_end_date <= ? then 0 else 1 end', [$endOfToday])
                ->orderBy('probation_end_date')
                ->orderBy('id');
        }

        return $query->paginate(self::PER_PAGE)->withQueryString();
    }

    /**
     * Extra review fields for the eligibility table (days left / overdue, bar).
     *
     * @return array{
     *     daysRemaining: int|null,
     *     daysOverdue: int|null,
     *     probationComplete: bool,
     *     probationPercent: int,
     *     reapplicationEligibleAtPreview: string|null
     * }
     */
    public function reviewAttributes(MemberProfile $profile): array
    {
        $complete = $this->probationHasEnded($profile);
        $daysRemaining = null;
        $daysOverdue = null;
        $percent = 0;

        if ($profile->probation_start_date !== null && $profile->probation_end_date !== null) {
            $start = $profile->probation_start_date->copy()->startOfDay();
            $end = $profile->probation_end_date->copy()->startOfDay();
            $today = now()->startOfDay();
            $daysTotal = max(1, (int) $start->diffInDays($end));

            if ($complete) {
                $daysOverdue = (int) $end->diffInDays($today);
                $percent = 100;
            } else {
                $daysRemaining = (int) max(0, $today->diffInDays($end, false));
                $daysCompleted = (int) max(0, min($daysTotal, $start->diffInDays($today)));
                $percent = (int) round(($daysCompleted / $daysTotal) * 100);
            }
        }

        return [
            'daysRemaining' => $daysRemaining,
            'daysOverdue' => $daysOverdue,
            'probationComplete' => $complete,
            'probationPercent' => $percent,
            'reapplicationEligibleAtPreview' => now()
                ->addDays(MemberProfile::reapplicationWaitDays())
                ->toIso8601String(),
        ];
    }

    /**
     * Mark a probationary member eligible after probation ends and contributions
     * are confirmed (system or admin). Returns false when the status is no
     * longer probationary (including an idempotent second call).
     *
     * @throws ValidationException
     */
    public function markEligible(
        MemberProfile $profile,
        ?User $admin,
        bool $contributionsConfirmed,
        ?string $notes = null,
    ): bool {
        return DB::transaction(function () use ($profile, $admin, $contributionsConfirmed, $notes): bool {
            $locked = MemberProfile::query()->whereKey($profile->getKey())->lockForUpdate()->first();

            if ($locked === null || $locked->eligibility_status !== EligibilityStatusEnum::PROBATIONARY || $locked->membership_status !== MembershipStatusEnum::APPROVED) {
                return false;
            }

            if (! $this->probationHasEnded($locked)) {
                throw ValidationException::withMessages([
                    'profile' => 'Probation has not ended yet. This member cannot be marked eligible.',
                ]);
            }

            $contributions = $this->requiredContributionsComplete($locked);

            if ($contributions === false) {
                throw ValidationException::withMessages([
                    'contributionsConfirmed' => 'Required contributions during probation are incomplete.',
                ]);
            }

            if ($contributions === null && ! $contributionsConfirmed) {
                throw ValidationException::withMessages([
                    'contributionsConfirmed' => 'Confirm that all required contributions were made during probation.',
                ]);
            }

            $locked->update([
                'membership_status' => MembershipStatusEnum::APPROVED,
                'eligibility_status' => EligibilityStatusEnum::ELIGIBLE,
                'reviewed_by' => $admin?->id ?? $locked->reviewed_by,
                'admin_notes' => $notes !== null && $notes !== '' ? $notes : $locked->admin_notes,
            ]);

            MembershipEvent::create([
                'member_profile_id' => $locked->id,
                'type' => MembershipEvent::TYPE_ELIGIBLE,
                'actor_id' => $admin?->id,
                'reason' => $contributions === true
                    ? 'contributions_verified_by_system'
                    : 'contributions_confirmed',
                'note' => $notes !== null && $notes !== '' ? $notes : null,
                'reapply_after' => null,
            ]);

            $locked->loadMissing('user');
            $locked->user->notify(new MembershipStatusNotification(MembershipStatusNotification::ELIGIBLE));

            if ($admin !== null) {
                $this->recordActivity(
                    $admin,
                    'Marked member eligible',
                    $this->targetLabel($locked),
                );
            }

            return true;
        });
    }

    /**
     * Explicit admin removal. Never called automatically. Allowed from
     * probationary, eligible, or overdue_contribution only.
     *
     * @throws ValidationException
     */
    public function remove(MemberProfile $profile, User $admin, string $reason): bool
    {
        $reason = trim($reason);

        if ($reason === '') {
            throw ValidationException::withMessages([
                'reason' => 'A removal reason is required.',
            ]);
        }

        return DB::transaction(function () use ($profile, $admin, $reason): bool {
            $locked = MemberProfile::query()->whereKey($profile->getKey())->lockForUpdate()->first();

            $removableMembership = [
                MembershipStatusEnum::APPROVED,
                MembershipStatusEnum::SUSPENDED,
            ];

            if ($locked === null || ! in_array($locked->membership_status, $removableMembership, true)) {
                return false;
            }

            $now = now();
            $reapplyAfter = $now->copy()->addDays(MemberProfile::reapplicationWaitDays());

            $locked->update([
                'membership_status' => MembershipStatusEnum::REMOVED,
                'eligibility_status' => EligibilityStatusEnum::NOT_ELIGIBLE,
                'removed_at' => $now,
                'removal_reason' => $reason,
                'reapplication_eligible_at' => $reapplyAfter,
                'reviewed_by' => $admin->id,
            ]);

            app(MembershipPeriodService::class)->close($locked, $reason);

            MembershipEvent::create([
                'member_profile_id' => $locked->id,
                'type' => MembershipEvent::TYPE_REMOVED,
                'actor_id' => $admin->id,
                'reason' => $reason,
                'note' => null,
                'reapply_after' => $reapplyAfter,
            ]);

            $locked->loadMissing('user');
            $this->recordActivity(
                $admin,
                'Removed member',
                $this->targetLabel($locked),
            );

            $locked->user->notify(new MembershipStatusNotification(MembershipStatusNotification::REMOVED));

            return true;
        });
    }

    /**
     * Permanent end of membership: unlike removal there is no reapplication.
     *
     * @throws ValidationException
     */
    public function terminate(MemberProfile $profile, User $admin, string $reason): bool
    {
        $reason = trim($reason);

        if ($reason === '') {
            throw ValidationException::withMessages([
                'reason' => 'A termination reason is required.',
            ]);
        }

        return DB::transaction(function () use ($profile, $admin, $reason): bool {
            $locked = MemberProfile::query()->whereKey($profile->getKey())->lockForUpdate()->first();

            if ($locked === null || ! in_array($locked->membership_status, [
                MembershipStatusEnum::APPROVED,
                MembershipStatusEnum::SUSPENDED,
            ], true)) {
                return false;
            }

            $locked->update([
                'membership_status' => MembershipStatusEnum::TERMINATED,
                'eligibility_status' => EligibilityStatusEnum::NOT_ELIGIBLE,
                'reviewed_by' => $admin->id,
            ]);

            app(MembershipPeriodService::class)->close($locked, $reason);

            MembershipEvent::create([
                'member_profile_id' => $locked->id,
                'type' => MembershipEvent::TYPE_TERMINATED,
                'actor_id' => $admin->id,
                'reason' => $reason,
                'note' => null,
                'reapply_after' => null,
            ]);

            $locked->loadMissing('user');
            $this->recordActivity($admin, 'Terminated membership', $this->targetLabel($locked));
            $locked->user->notify(new MembershipStatusNotification(MembershipStatusNotification::TERMINATED));

            return true;
        });
    }

    /**
     * Probationary members whose probation end date has passed (for the review command).
     *
     * @return list<MemberProfile>
     */
    public function probationEndedForReview(): array
    {
        return MemberProfile::query()
            ->with('user')
            ->where('eligibility_status', EligibilityStatusEnum::PROBATIONARY)
            ->whereNotNull('probation_end_date')
            ->whereDate('probation_end_date', '<=', now()->toDateString())
            ->orderBy('probation_end_date')
            ->get()
            ->all();
    }

    public function probationHasEnded(MemberProfile $profile): bool
    {
        if ($profile->probation_end_date === null) {
            return false;
        }

        return $profile->probation_end_date->copy()->startOfDay()
            ->lessThanOrEqualTo(now()->startOfDay());
    }

    private function targetLabel(MemberProfile $profile): string
    {
        $name = $profile->user->name;
        $number = $profile->membership_number;

        return $number !== null ? "{$name} (#{$number})" : $name;
    }

    private function recordActivity(User $admin, string $action, string $target): void
    {
        AdminActivity::create([
            'admin_id' => $admin->id,
            'action' => $action,
            'target' => $target,
        ]);
    }
}
