<?php

namespace App\Services;

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\CampaignStatusEnum;
use App\Enums\ChangeRequestStatusEnum;
use App\Enums\EligibilityStatusEnum;
use App\Enums\FundDistributionStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\FundDistribution;
use App\Models\JoiningFeeObligation;
use App\Models\MemberProfile;
use App\Models\MembershipChangeRequest;
use App\Models\Receipt;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Str;

class AdminDashboardService
{
    /**
     * Campaign, contribution and distribution widgets.
     *
     * @return array{
     *     activeCampaigns: int,
     *     closedCampaigns: int,
     *     pendingCount: int,
     *     verifiedTotalCents: int,
     *     pendingDistributions: int,
     *     pending: list<array{id: string, memberName: string, campaignTitle: string}>,
     *     overdue: list<array{id: string, memberName: string, campaignTitle: string, daysOverdue: int}>,
     *     monthly: list<array{month: string, amount: float}>,
     *     statusCounts: array{paid: int, unpaid: int, overdue: int, pending: int},
     *     campaignPerformance: list<array{name: string, expected: int, paid: int}>
     * }
     */
    public function contributionOverview(int $limit = 5): array
    {
        $submitted = CampaignObligation::query()->where('status', CampaignObligationStatusEnum::Submitted);
        $pastDue = CampaignObligation::query()->pastDue()->count();
        $paid = CampaignObligation::query()->where('status', CampaignObligationStatusEnum::Paid);

        $row = fn (CampaignObligation $obligation): array => [
            'id' => (string) $obligation->id,
            'memberName' => $obligation->memberProfile?->user?->name ?? 'Member',
            'campaignTitle' => $obligation->campaign?->title ?? 'Campaign',
        ];

        return [
            'activeCampaigns' => Campaign::query()->where('status', CampaignStatusEnum::Published)->count(),
            'closedCampaigns' => Campaign::query()->whereIn('status', [CampaignStatusEnum::Closed, CampaignStatusEnum::Archived])->count(),
            'pendingCount' => (clone $submitted)->count(),
            'verifiedTotalCents' => (int) Receipt::query()->whereNotNull('campaign_obligation_id')->sum('amount_cents'),
            'pendingDistributions' => FundDistribution::query()
                ->whereIn('status', [FundDistributionStatusEnum::Pending, FundDistributionStatusEnum::ReadyForDistribution])
                ->count(),
            'pending' => (clone $submitted)
                ->with(['campaign', 'memberProfile.user'])
                ->latest('updated_at')
                ->limit($limit)
                ->get()
                ->map($row)
                ->all(),
            'overdue' => CampaignObligation::query()
                ->pastDue()
                ->with(['campaign', 'memberProfile.user'])
                ->orderBy(Campaign::query()->select('due_at')->whereColumn('campaigns.id', 'campaign_obligations.campaign_id'))
                ->orderBy('id')
                ->limit($limit)
                ->get()
                ->map(fn (CampaignObligation $obligation): array => [
                    ...$row($obligation),
                    'daysOverdue' => $obligation->daysOverdue(),
                ])
                ->all(),
            'monthly' => $this->monthlyContributions(),
            'statusCounts' => [
                'paid' => (clone $paid)->count(),
                'unpaid' => CampaignObligation::query()->owed()->count() - $pastDue,
                'overdue' => $pastDue,
                'pending' => (clone $submitted)->count(),
            ],
            'campaignPerformance' => Campaign::query()
                ->whereNot('status', CampaignStatusEnum::Draft)
                ->withCount([
                    'obligations',
                    'obligations as paid_count' => fn ($query) => $query->where('status', CampaignObligationStatusEnum::Paid),
                ])
                ->latest('id')
                ->limit(6)
                ->get()
                ->reverse()
                ->map(fn (Campaign $campaign): array => [
                    'name' => Str::limit($campaign->deceased_name, 12),
                    'expected' => (int) $campaign->obligations_count,
                    'paid' => (int) $campaign->paid_count,
                ])
                ->values()
                ->all(),
        ];
    }

    /**
     * Verified campaign money by the month the member paid, last six months.
     *
     * @return list<array{month: string, amount: float}>
     */
    private function monthlyContributions(int $months = 6): array
    {
        return collect(range($months - 1, 0))
            ->map(function (int $monthsAgo): array {
                $month = now()->subMonthsNoOverflow($monthsAgo);

                return [
                    'month' => $month->format('M'),
                    'amount' => (int) Receipt::query()
                        ->whereNotNull('campaign_obligation_id')
                        ->whereDate('paid_at', '>=', $month->copy()->startOfMonth())
                        ->whereDate('paid_at', '<=', $month->copy()->endOfMonth())
                        ->sum('amount_cents') / 100,
                ];
            })
            ->all();
    }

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
     * Total Members counts everyone approved or suspended (removed, terminated and pending
     * are left out). Fully Active Members ("eligible") is a smaller group: probation finished
     * and nothing overdue. Overdue means suspended or money past its deadline, so eligible,
     * probationary and overdue never count the same member twice and add up to the total.
     *
     * @return array{totalMembers: int, approved: int, suspended: int, pending: int, probationary: int, eligible: int, overdue: int, removed: int}
     */
    public function memberStats(): array
    {
        $count = fn (MembershipStatusEnum $status): int => MemberProfile::query()
            ->where('membership_status', $status)
            ->count();

        $notOverdue = fn (EligibilityStatusEnum $status): int => $this->currentMembers()
            ->whereNot(fn (Builder $query) => $this->overdueMembers($query))
            ->where('eligibility_status', $status)
            ->count();

        return [
            'totalMembers' => $this->currentMembers()->count(),
            'approved' => $count(MembershipStatusEnum::APPROVED),
            'suspended' => $count(MembershipStatusEnum::SUSPENDED),
            'pending' => $count(MembershipStatusEnum::PENDING_APPROVAL),
            'probationary' => $notOverdue(EligibilityStatusEnum::PROBATIONARY),
            'eligible' => $notOverdue(EligibilityStatusEnum::ELIGIBLE),
            'overdue' => $this->currentMembers()->where(fn (Builder $query) => $this->overdueMembers($query))->count(),
            'removed' => $count(MembershipStatusEnum::REMOVED),
        ];
    }

    /**
     * @return Builder<MemberProfile>
     */
    private function currentMembers(): Builder
    {
        return MemberProfile::query()->whereIn('membership_status', [
            MembershipStatusEnum::APPROVED,
            MembershipStatusEnum::SUSPENDED,
        ]);
    }

    /**
     * @param  Builder<MemberProfile>  $query
     */
    private function overdueMembers(Builder $query): void
    {
        $query->where('membership_status', MembershipStatusEnum::SUSPENDED)
            ->orWhereHas('campaignObligations', fn (Builder $obligations) => $obligations->pastDue())
            ->orWhereHas('joiningFeeObligation', fn (Builder $fee) => $fee->pastDue());
    }

    /**
     * Members at the end of each of the last six months: approved by then and not removed
     * yet. The current month is today's member count, so it matches the Total Members card.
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
                    'members' => $monthsAgo === 0
                        ? $this->currentMembers()->count()
                        : MemberProfile::query()
                            ->whereNotNull('approved_at')
                            ->where('approved_at', '<=', $monthEnd)
                            ->where(fn (Builder $query) => $query
                                ->whereNull('removed_at')
                                ->orWhere('removed_at', '>', $monthEnd))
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
