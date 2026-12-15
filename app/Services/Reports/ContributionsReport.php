<?php

namespace App\Services\Reports;

use App\Enums\CampaignObligationStatusEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * Overdue means owed past the deadline and unpaid means owed but not yet due,
 * the same split the admin dashboard shows.
 */
class ContributionsReport extends Report
{
    public function headers(): array
    {
        return ['Member', 'Campaign', 'Amount', 'Status', 'Submitted', 'Verified'];
    }

    /**
     * @param  CampaignObligation  $model
     */
    public function cells(Model $model): array
    {
        $status = $model->daysOverdue() > 0 ? CampaignObligationStatusEnum::Overdue : $model->status;

        return [
            $model->memberProfile?->user?->name ?? '—',
            $model->campaign?->title ?? '—',
            $this->money($model->amount_due_cents),
            $status->label(),
            $this->formatDate($model->submissions->max('submitted_at')),
            $this->formatDate($model->verified_at),
        ];
    }

    public function stats(array $filters): array
    {
        $query = $this->query($filters);

        return [
            ['label' => 'Total Records', 'value' => (clone $query)->count()],
            ['label' => 'Verified Amount', 'value' => $this->money((int) (clone $query)->where('status', CampaignObligationStatusEnum::Paid)->sum('amount_due_cents'))],
            ['label' => 'Outstanding Amount', 'value' => $this->money((int) (clone $query)->owed()->sum('amount_due_cents'))],
            ['label' => 'Pending Verification', 'value' => (clone $query)->where('status', CampaignObligationStatusEnum::Submitted)->count()],
        ];
    }

    public function chart(array $filters): array
    {
        $query = $this->query($filters);
        $overdue = (clone $query)->pastDue()->count();

        return [
            'title' => 'Records by status',
            'format' => 'number',
            'data' => [
                ['label' => 'Paid', 'value' => (clone $query)->where('status', CampaignObligationStatusEnum::Paid)->count()],
                ['label' => 'Submitted', 'value' => (clone $query)->where('status', CampaignObligationStatusEnum::Submitted)->count()],
                ['label' => 'Unpaid', 'value' => (clone $query)->owed()->count() - $overdue],
                ['label' => 'Overdue', 'value' => $overdue],
            ],
        ];
    }

    public function statusOptions(): array
    {
        return collect(CampaignObligationStatusEnum::cases())
            ->mapWithKeys(fn (CampaignObligationStatusEnum $status): array => [$status->value => $status->label()])
            ->all();
    }

    public function extraFilters(): array
    {
        return [
            ['key' => 'campaign', 'label' => 'All campaigns', 'options' => Campaign::query()->latest('id')->pluck('title', 'id')->all()],
        ];
    }

    protected function query(array $filters): Builder
    {
        $search = $filters['search'];
        $query = CampaignObligation::query()
            ->when($filters['campaign'] !== '', fn (Builder $query) => $query->where('campaign_id', $filters['campaign']))
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->whereHas('campaign', fn (Builder $campaign) => $campaign->where('title', 'like', "%{$search}%"))
                        ->orWhereHas('memberProfile.user', fn (Builder $user) => $user->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%"))
                        ->orWhereHas('memberProfile', fn (Builder $profile) => $profile->where('membership_number', $search));
                });
            });

        match ($filters['status']) {
            '' => null,
            'overdue' => $query->pastDue(),
            'unpaid' => $query->owed()->whereNotIn('id', CampaignObligation::query()->pastDue()->select('id')),
            default => $query->where('status', $filters['status']),
        };

        if ($filters['from'] !== '' || $filters['to'] !== '') {
            $query->whereHas('campaign', fn (Builder $campaign) => $this->betweenDates($campaign, 'announcement_at', $filters));
        }

        return $query;
    }

    protected function ordered(array $filters): Builder
    {
        return $this->query($filters)
            ->with(['campaign', 'memberProfile.user', 'submissions'])
            ->latest('id');
    }
}
