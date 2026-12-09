<?php

namespace App\Services;

use App\Enums\MemberStatusEnum;
use App\Models\AdminActivity;
use App\Models\MemberProfile;
use Illuminate\Database\Eloquent\Collection;

class AdminDashboardService
{
    /**
     * Member counts by status group.
     *
     * @return array{totalMembers: int, approved: int, pending: int, probationary: int, eligible: int, overdue: int, removed: int}
     */
    public function memberStats(): array
    {
        /** @var array<string, int> $counts */
        $counts = MemberProfile::query()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status')
            ->map(fn ($total): int => (int) $total)
            ->all();

        $count = fn (MemberStatusEnum ...$statuses): int => array_sum(
            array_map(fn (MemberStatusEnum $status): int => $counts[$status->value] ?? 0, $statuses),
        );

        return [
            'totalMembers' => $count(...MemberStatusEnum::activeStatuses()),
            'approved' => $count(MemberStatusEnum::APPROVED, MemberStatusEnum::ELIGIBLE),
            'pending' => $count(MemberStatusEnum::PENDING_APPROVAL),
            'probationary' => $count(MemberStatusEnum::PROBATIONARY),
            'eligible' => $count(MemberStatusEnum::ELIGIBLE),
            'overdue' => $count(MemberStatusEnum::OVERDUE_CONTRIBUTION),
            'removed' => $count(MemberStatusEnum::REMOVED),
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
            ->with(['user', 'nextOfKin', 'familyMembers'])
            ->where('status', MemberStatusEnum::PENDING_APPROVAL)
            ->latest('applied_at')
            ->limit($limit)
            ->get();
    }

    /**
     * Latest administrative actions, shaped for the dashboard feed.
     *
     * @return list<array{id: string, adminName: string, action: string, target: string, timestamp: string|null}>
     */
    public function recentActivities(int $limit = 6): array
    {
        return AdminActivity::query()
            ->with('admin:id,name')
            ->latest()
            ->limit($limit)
            ->get()
            ->map(fn (AdminActivity $activity): array => [
                'id' => (string) $activity->id,
                'adminName' => $activity->admin?->name ?? 'System',
                'action' => $activity->action,
                'target' => $activity->target,
                'timestamp' => $activity->created_at?->toIso8601String(),
            ])
            ->all();
    }
}
