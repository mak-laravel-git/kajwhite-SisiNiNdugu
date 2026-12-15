<?php

namespace App\Services\Reports;

use App\Enums\CampaignCollectionMethodEnum;
use App\Enums\FundDistributionStatusEnum;
use App\Models\FundDistribution;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class DistributionsReport extends Report
{
    public function headers(): array
    {
        return ['Campaign', 'Recipient', 'Method', 'Collected', 'Admin Fee', 'Distribution', 'Distributed', 'Status', 'Date'];
    }

    /**
     * @param  FundDistribution  $model
     */
    public function cells(Model $model): array
    {
        return [
            $model->campaign?->title ?? '—',
            $model->recipient_name,
            $model->collection_method->label(),
            $this->money($model->total_collected_cents),
            $this->money($model->administrative_fee_cents),
            $this->money($model->distribution_amount_cents),
            $this->money($model->distributed_amount_cents),
            $model->status->label(),
            $this->formatDate($model->distribution_date),
        ];
    }

    public function stats(array $filters): array
    {
        $query = $this->query($filters);
        $done = (clone $query)->whereIn('status', [FundDistributionStatusEnum::Distributed, FundDistributionStatusEnum::Reconciled]);

        return [
            ['label' => 'Total Distributions', 'value' => (clone $query)->count()],
            ['label' => 'Distributed', 'value' => (clone $done)->count()],
            ['label' => 'Pending', 'value' => (clone $query)->whereIn('status', [FundDistributionStatusEnum::Pending, FundDistributionStatusEnum::ReadyForDistribution])->count()],
            ['label' => 'Total Distributed', 'value' => $this->money((int) $done->sum('distributed_amount_cents'))],
            ['label' => 'Admin Fees', 'value' => $this->money((int) $query->sum('administrative_fee_cents'))],
        ];
    }

    public function chart(array $filters): array
    {
        $query = $this->query($filters);

        return [
            'title' => 'Collected amount by method',
            'format' => 'money',
            'data' => collect(CampaignCollectionMethodEnum::cases())
                ->map(fn (CampaignCollectionMethodEnum $method): array => [
                    'label' => $method->label(),
                    'value' => (int) (clone $query)->where('collection_method', $method)->sum('total_collected_cents') / 100,
                ])
                ->all(),
        ];
    }

    public function statusOptions(): array
    {
        return collect(FundDistributionStatusEnum::cases())
            ->mapWithKeys(fn (FundDistributionStatusEnum $status): array => [$status->value => $status->label()])
            ->all();
    }

    public function extraFilters(): array
    {
        return [
            ['key' => 'method', 'label' => 'All methods', 'options' => collect(CampaignCollectionMethodEnum::cases())
                ->mapWithKeys(fn (CampaignCollectionMethodEnum $method): array => [$method->value => $method->label()])
                ->all()],
        ];
    }

    protected function query(array $filters): Builder
    {
        $search = $filters['search'];
        $query = FundDistribution::query()
            ->when($filters['status'] !== '', fn (Builder $query) => $query->where('status', $filters['status']))
            ->when($filters['method'] !== '', fn (Builder $query) => $query->where('collection_method', $filters['method']))
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->where('recipient_name', 'like', "%{$search}%")
                        ->orWhere('payment_reference', 'like', "%{$search}%")
                        ->orWhereHas('campaign', fn (Builder $campaign) => $campaign->where('title', 'like', "%{$search}%"));
                });
            });

        $this->betweenDates($query, 'distribution_date', $filters);

        return $query;
    }

    protected function ordered(array $filters): Builder
    {
        return $this->query($filters)->with('campaign')->latest('id');
    }
}
