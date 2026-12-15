<?php

namespace App\Services\Reports;

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\CampaignStatusEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class CampaignsReport extends Report
{
    public function headers(): array
    {
        return ['Campaign', 'Deceased', 'Required', 'Contributors', 'Collected', 'Outstanding', 'Status', 'Announced'];
    }

    /**
     * @param  Campaign  $model
     */
    public function cells(Model $model): array
    {
        return [
            $model->title,
            $model->deceased_name,
            $this->money($model->amount_per_member_cents),
            $model->paid_count.'/'.$model->obligations_count,
            $this->money((int) $model->collected_cents),
            $this->money((int) $model->outstanding_cents),
            $model->status->label(),
            $this->formatDate($model->announcement_at),
        ];
    }

    public function stats(array $filters): array
    {
        $query = $this->query($filters);

        return [
            ['label' => 'Total Campaigns', 'value' => (clone $query)->count()],
            ['label' => 'Published', 'value' => (clone $query)->where('status', CampaignStatusEnum::Published)->count()],
            ['label' => 'Closed / Archived', 'value' => (clone $query)->whereIn('status', [CampaignStatusEnum::Closed, CampaignStatusEnum::Archived])->count()],
            ['label' => 'Total Collected', 'value' => $this->money((int) CampaignObligation::query()
                ->whereIn('campaign_id', (clone $query)->select('id'))
                ->where('status', CampaignObligationStatusEnum::Paid)
                ->sum('amount_due_cents'))],
        ];
    }

    public function chart(array $filters): array
    {
        return [
            'title' => 'Collected by campaign (latest 8)',
            'format' => 'money',
            'data' => $this->ordered($filters)
                ->limit(8)
                ->get()
                ->reverse()
                ->map(fn (Campaign $campaign): array => [
                    'label' => Str::limit($campaign->deceased_name, 12),
                    'value' => (int) $campaign->collected_cents / 100,
                ])
                ->values()
                ->all(),
        ];
    }

    public function statusOptions(): array
    {
        return collect(CampaignStatusEnum::cases())
            ->mapWithKeys(fn (CampaignStatusEnum $status): array => [$status->value => $status->label()])
            ->all();
    }

    protected function query(array $filters): Builder
    {
        $search = $filters['search'];
        $query = Campaign::query()
            ->when($filters['status'] !== '', fn (Builder $query) => $query->where('status', $filters['status']))
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(fn (Builder $query) => $query->where('title', 'like', "%{$search}%")
                    ->orWhere('deceased_name', 'like', "%{$search}%"));
            });

        $this->betweenDates($query, 'announcement_at', $filters);

        return $query;
    }

    protected function ordered(array $filters): Builder
    {
        $paid = fn (Builder $query) => $query->where('status', CampaignObligationStatusEnum::Paid);

        return $this->query($filters)
            ->withCount(['obligations', 'obligations as paid_count' => $paid])
            ->withSum(['obligations as collected_cents' => $paid], 'amount_due_cents')
            ->withSum(['obligations as outstanding_cents' => fn (Builder $query) => $query->whereIn('status', CampaignObligation::owedStatuses())], 'amount_due_cents')
            ->latest('id');
    }
}
