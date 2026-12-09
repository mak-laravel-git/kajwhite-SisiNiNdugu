<?php

namespace App\Http\Controllers\Admin;

use App\Enums\MemberStatusEnum;
use App\Http\Controllers\Controller;
use App\Http\Resources\MemberProfileResource;
use App\Models\AdminActivity;
use App\Models\MemberProfile;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(): Response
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

        $recentApplications = MemberProfile::query()
            ->with(['user', 'nextOfKin', 'familyMembers'])
            ->where('status', MemberStatusEnum::PENDING_APPROVAL)
            ->latest('applied_at')
            ->limit(5)
            ->get();

        return Inertia::render('admin/dashboard', [
            'memberStats' => [
                'totalMembers' => $count(...MemberStatusEnum::activeStatuses()),
                'approved' => $count(MemberStatusEnum::APPROVED, MemberStatusEnum::ELIGIBLE),
                'pending' => $count(MemberStatusEnum::PENDING_APPROVAL),
                'probationary' => $count(MemberStatusEnum::PROBATIONARY),
                'eligible' => $count(MemberStatusEnum::ELIGIBLE),
                'overdue' => $count(MemberStatusEnum::OVERDUE_CONTRIBUTION),
                'removed' => $count(MemberStatusEnum::REMOVED),
            ],
            'membershipGrowth' => $this->membershipGrowth(),
            'recentApplications' => $recentApplications
                ->map(fn (MemberProfile $profile): array => MemberProfileResource::make($profile)->resolve())
                ->values(),
            'recentActivities' => AdminActivity::query()
                ->with('admin:id,name')
                ->latest()
                ->limit(6)
                ->get()
                ->map(fn (AdminActivity $activity): array => [
                    'id' => (string) $activity->id,
                    'adminName' => $activity->admin?->name ?? 'System',
                    'action' => $activity->action,
                    'target' => $activity->target,
                    'timestamp' => $activity->created_at?->toIso8601String(),
                ])
                ->values(),
        ]);
    }

    /**
     * Cumulative approved members at the end of each of the last six months.
     *
     * @return list<array{month: string, members: int}>
     */
    private function membershipGrowth(): array
    {
        return collect(range(5, 0))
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
}
