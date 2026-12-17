<?php

namespace App\Services\Reports;

use App\Enums\JoiningFeeStatusEnum;
use App\Models\JoiningFeeObligation;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * Membership fees are kept apart from campaign money.
 */
class JoiningFeesReport extends Report
{
    public function headers(): array
    {
        return ['Member', 'Fee', 'Amount', 'Status', 'Reference', 'Submitted', 'Verified'];
    }

    /**
     * @param  JoiningFeeObligation  $model
     */
    public function cells(Model $model): array
    {
        $submission = $model->submissions->sortByDesc('submitted_at')->first();

        return [
            $model->memberProfile?->user?->name ?? '—',
            $model->label(),
            $this->money($model->amount_cents),
            ucfirst($model->status->value),
            $submission?->reference ?? '—',
            $this->formatDate($submission?->submitted_at),
            $this->formatDate($model->verified_at),
        ];
    }

    public function stats(array $filters): array
    {
        $query = $this->query($filters);
        $verified = (clone $query)->where('status', JoiningFeeStatusEnum::VERIFIED);

        return [
            ['label' => 'Total Records', 'value' => (clone $query)->count()],
            ['label' => 'Verified', 'value' => (clone $verified)->count()],
            ['label' => 'Pending', 'value' => (clone $query)->where('status', JoiningFeeStatusEnum::SUBMITTED)->count()],
            ['label' => 'Total Collected', 'value' => $this->money((int) $verified->sum('amount_cents'))],
        ];
    }

    public function chart(array $filters): array
    {
        $counts = $this->query($filters)
            ->toBase()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return [
            'title' => 'Fees by status',
            'format' => 'number',
            'data' => collect($this->statusOptions())
                ->map(fn (string $label, string $status): array => ['label' => $label, 'value' => (int) ($counts[$status] ?? 0)])
                ->values()
                ->all(),
        ];
    }

    public function statusOptions(): array
    {
        return collect(JoiningFeeStatusEnum::cases())
            ->mapWithKeys(fn (JoiningFeeStatusEnum $status): array => [$status->value => ucfirst($status->value)])
            ->all();
    }

    protected function query(array $filters): Builder
    {
        $search = $filters['search'];
        $query = JoiningFeeObligation::query()
            ->when($filters['status'] !== '', fn (Builder $query) => $query->where('status', $filters['status']))
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->whereHas('memberProfile.user', fn (Builder $user) => $user->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%"));
            });

        $this->betweenDates($query, 'created_at', $filters);

        return $query;
    }

    protected function ordered(array $filters): Builder
    {
        return $this->query($filters)
            ->with(['memberProfile.user', 'submissions'])
            ->latest('id');
    }
}
