<?php

namespace App\Services\Reports;

use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\MemberProfile;
use App\Support\DmvStates;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class MembersReport extends Report
{
    public function headers(): array
    {
        return ['Member #', 'Name', 'Email', 'State', 'Status', 'Eligibility', 'Registered', 'Fee paid', 'Joined'];
    }

    /**
     * @param  MemberProfile  $model
     */
    public function cells(Model $model): array
    {
        return [
            $model->membership_number !== null ? '#'.$model->membership_number : '—',
            $model->user?->name ?? '—',
            $model->user?->email ?? '—',
            $model->state ?? '—',
            $this->label($model->membership_status->value),
            $this->label($model->effectiveEligibility((bool) $model->has_past_due)->value),
            $this->formatDate($model->applied_at),
            $this->formatDate($model->membershipPeriods->sortByDesc('id')->first()?->fee_paid_at),
            $this->formatDate($model->approved_at),
        ];
    }

    public function stats(array $filters): array
    {
        $query = $this->query($filters);
        $eligible = (clone $query)->where('eligibility_status', EligibilityStatusEnum::ELIGIBLE);
        $pastDue = (clone $eligible)
            ->where(fn (Builder $query) => $query
                ->whereHas('campaignObligations', fn (Builder $obligations) => $obligations->pastDue())
                ->orWhereHas('joiningFeeObligation', fn (Builder $fee) => $fee->pastDue()))
            ->count();

        return [
            ['label' => 'Total Records', 'value' => (clone $query)->count()],
            // Eligible on record, minus those with money past its deadline.
            ['label' => 'Eligible', 'value' => $eligible->count() - $pastDue],
            ['label' => 'Probationary', 'value' => (clone $query)->where('eligibility_status', EligibilityStatusEnum::PROBATIONARY)->count()],
            ['label' => 'Removed', 'value' => (clone $query)->where('membership_status', MembershipStatusEnum::REMOVED)->count()],
        ];
    }

    public function chart(array $filters): array
    {
        $counts = $this->query($filters)
            ->toBase()
            ->selectRaw('membership_status, count(*) as total')
            ->groupBy('membership_status')
            ->pluck('total', 'membership_status');

        return [
            'title' => 'Members by status',
            'format' => 'number',
            'data' => collect($this->statusOptions())
                ->map(fn (string $label, string $status): array => ['label' => $label, 'value' => (int) ($counts[$status] ?? 0)])
                ->values()
                ->all(),
        ];
    }

    public function statusOptions(): array
    {
        return collect(MembershipStatusEnum::cases())
            ->mapWithKeys(fn (MembershipStatusEnum $status): array => [$status->value => $this->label($status->value)])
            ->all();
    }

    public function extraFilters(): array
    {
        return [
            ['key' => 'state', 'label' => 'All states', 'options' => array_combine(DmvStates::ALL, DmvStates::ALL)],
        ];
    }

    protected function query(array $filters): Builder
    {
        $search = $filters['search'];
        $query = MemberProfile::query()
            ->when($filters['status'] !== '', fn (Builder $query) => $query->where('membership_status', $filters['status']))
            ->when($filters['state'] !== '', fn (Builder $query) => $query->where('state', $filters['state']))
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->where('membership_number', $search)
                        ->orWhereHas('user', fn (Builder $user) => $user->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%"));
                });
            });

        $this->betweenDates($query, 'applied_at', $filters);

        return $query;
    }

    protected function ordered(array $filters): Builder
    {
        return $this->query($filters)
            ->with(['user', 'joiningFeeObligation', 'membershipPeriods'])
            ->withExists(['campaignObligations as has_past_due' => fn (Builder $obligations) => $obligations->pastDue()])
            ->orderByRaw('membership_number is null')
            ->orderBy('membership_number')
            ->orderBy('id');
    }

    private function label(string $value): string
    {
        return ucwords(str_replace('_', ' ', $value));
    }
}
