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
            $model->isPastDue() ? 'Overdue' : $this->statusLabel($model->status),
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
            ->pluck('total', 'status')
            ->all();

        // Overdue fees are unpaid or rejected rows past their date: count them once.
        foreach ($this->query($filters)->pastDue()->get() as $fee) {
            $counts[$fee->status->value]--;
            $counts['overdue'] = ($counts['overdue'] ?? 0) + 1;
        }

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
        return [
            ...collect(JoiningFeeStatusEnum::cases())
                ->mapWithKeys(fn (JoiningFeeStatusEnum $status): array => [$status->value => $this->statusLabel($status)])
                ->all(),
            'overdue' => 'Overdue',
        ];
    }

    private function statusLabel(JoiningFeeStatusEnum $status): string
    {
        return $status === JoiningFeeStatusEnum::VERIFIED ? 'Paid' : ucfirst($status->value);
    }

    protected function query(array $filters): Builder
    {
        $search = $filters['search'];
        $query = JoiningFeeObligation::query()
            ->when($filters['status'] === 'overdue', fn (Builder $query) => $query->pastDue())
            ->when(! in_array($filters['status'], ['', 'overdue'], true), fn (Builder $query) => $query->where('status', $filters['status']))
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
