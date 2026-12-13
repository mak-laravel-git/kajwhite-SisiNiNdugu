<?php

namespace App\Services;

use App\Enums\ChangeRequestStatusEnum;
use App\Enums\EligibilityStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\JoiningFeeObligation;
use App\Models\MemberProfile;
use App\Models\MembershipChangeRequest;
use Illuminate\Database\Eloquent\Collection;

class AdminDashboardService
{
    /**
     * Pending membership info change requests awaiting admin action.
     */
    public function pendingChangeRequestCount(): int
    {
        return MembershipChangeRequest::query()
            ->where('status', ChangeRequestStatusEnum::PENDING)
            ->count();
    }

    /**
     * Member counts by status group.
     *
     * @return array{totalMembers: int, approved: int, pending: int, probationary: int, eligible: int, overdue: int, removed: int}
     */
    public function memberStats(): array
    {
        $membershipCounts = MemberProfile::query()
            ->selectRaw('membership_status, count(*) as total')
            ->groupBy('membership_status')
            ->pluck('total', 'membership_status')
            ->map(fn ($total): int => (int) $total)
            ->all();

        $eligibilityCounts = MemberProfile::query()
            ->selectRaw('eligibility_status, count(*) as total')
            ->groupBy('eligibility_status')
            ->pluck('total', 'eligibility_status')
            ->map(fn ($total): int => (int) $total)
            ->all();

        $membership = fn (MembershipStatusEnum ...$statuses): int => array_sum(
            array_map(fn (MembershipStatusEnum $status): int => $membershipCounts[$status->value] ?? 0, $statuses),
        );

        $eligibility = fn (EligibilityStatusEnum ...$statuses): int => array_sum(
            array_map(fn (EligibilityStatusEnum $status): int => $eligibilityCounts[$status->value] ?? 0, $statuses),
        );

        return [
            'totalMembers' => $membership(MembershipStatusEnum::APPROVED),
            'approved' => $membership(MembershipStatusEnum::APPROVED),
            'pending' => $membership(MembershipStatusEnum::PENDING_APPROVAL),
            'probationary' => $eligibility(EligibilityStatusEnum::PROBATIONARY),
            'eligible' => $eligibility(EligibilityStatusEnum::ELIGIBLE),
            'overdue' => $membership(MembershipStatusEnum::SUSPENDED),
            'removed' => $membership(MembershipStatusEnum::REMOVED),
        ];
    }

    /**
     * Cumulative approved members at the end of each of the last six months.
     *
     * @return list<array{month: string, members: int}>
     */
    public function membershipGrowth(int $months = 6): array
    {
        return collect(range($months - 1, 0))
            ->map(function (int $monthsAgo): array {
                $monthEnd = now()->subMonthsNoOverflow($monthsAgo)->endOfMonth();

                return [
                    'month' => $monthEnd->format('M'),
                    'members' => MemberProfile::query()
                        ->whereNotNull('approved_at')
                        ->where('approved_at', '<=', $monthEnd)
                        ->count(),
                ];
            })
            ->all();
    }

    /**
     * Newest applications still awaiting a decision.
     *
     * @return Collection<int, MemberProfile>
     */
    public function recentApplications(int $limit = 5): Collection
    {
        return MemberProfile::query()
            ->with(['user', 'nextOfKin', 'familyMembers', 'joiningFeeObligation'])
            ->where('membership_status', MembershipStatusEnum::PENDING_APPROVAL)
            ->latest('applied_at')
            ->limit($limit)
            ->get();
    }

    /**
     * Latest administrative actions, shaped for the dashboard feed.
     *
     * @return list<array{id: string, adminName: string, action: string, target: string, timestamp: string}>
     */
    public function recentActivities(int $limit = 8): array
    {
        return AdminActivity::query()
            ->with('admin')
            ->latest()
            ->limit($limit)
            ->get()
            ->map(fn (AdminActivity $activity): array => [
                'id' => (string) $activity->id,
                'adminName' => $activity->admin?->name ?? 'Admin',
                'action' => $activity->action,
                'target' => $activity->target,
                'timestamp' => $activity->created_at?->toIso8601String() ?? now()->toIso8601String(),
            ])
            ->all();
    }

    /**
     * Joining fee totals for dashboard widgets (DB-backed).
     *
     * @return array{verifiedTotalCents: int, pendingSubmittedCount: int}
     */
    public function joiningFeeStats(): array
    {
        return [
            'verifiedTotalCents' => (int) JoiningFeeObligation::query()
                ->where('status', JoiningFeeStatusEnum::VERIFIED)
                ->sum('amount_cents'),
            'pendingSubmittedCount' => JoiningFeeObligation::query()
                ->where('status', JoiningFeeStatusEnum::SUBMITTED)
                ->count(),
        ];
    }

    /**
     * Newest joining fees awaiting admin verification.
     *
     * @return list<array{id: string, memberProfileId: string, memberName: string, amountCents: int, submittedAt: string|null}>
     */
    public function pendingJoiningFees(int $limit = 5): array
    {
        return JoiningFeeObligation::query()
            ->with(['memberProfile.user', 'submissions' => fn ($query) => $query
                ->where('status', 'submitted')
                ->latest('submitted_at')])
            ->where('status', JoiningFeeStatusEnum::SUBMITTED)
            ->latest('updated_at')
            ->limit($limit)
            ->get()
            ->map(function (JoiningFeeObligation $obligation): array {
                $submission = $obligation->submissions->first();

                return [
                    'id' => (string) $obligation->id,
                    'memberProfileId' => (string) $obligation->member_profile_id,
                    'memberName' => $obligation->memberProfile?->user?->name ?? 'Member',
                    'amountCents' => $obligation->amount_cents,
                    'submittedAt' => $submission?->submitted_at?->toIso8601String(),
                ];
            })
            ->all();
    }
}
