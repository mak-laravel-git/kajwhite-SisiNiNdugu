<?php

namespace App\Services\Reports;

use Carbon\CarbonInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\LazyCollection;

/**
 * One admin report. The table, the summary cards, the chart and the CSV all
 * start from the same filtered query, so their numbers agree.
 */
abstract class Report
{
    public const PER_PAGE = 15;

    /**
     * @return list<string>
     */
    abstract public function headers(): array;

    /**
     * One record as it appears in the table and in the CSV.
     *
     * @return list<string>
     */
    abstract public function cells(Model $model): array;

    /**
     * @param  array<string, string>  $filters
     * @return list<array{label: string, value: int|string}>
     */
    abstract public function stats(array $filters): array;

    /**
     * @param  array<string, string>  $filters
     * @return array{title: string, format: 'number'|'money', data: list<array{label: string, value: int|float}>}
     */
    abstract public function chart(array $filters): array;

    /**
     * @return array<string, string> status value => label
     */
    abstract public function statusOptions(): array;

    /**
     * Filtered rows, unordered so they can be counted and grouped.
     *
     * @param  array<string, string>  $filters
     */
    abstract protected function query(array $filters): Builder;

    /**
     * The filtered rows with relations and a stable order.
     *
     * @param  array<string, string>  $filters
     */
    abstract protected function ordered(array $filters): Builder;

    /**
     * Drop-down filters besides status.
     *
     * @return list<array{key: string, label: string, options: array<int|string, string>}>
     */
    public function extraFilters(): array
    {
        return [];
    }

    /**
     * Unknown values are dropped, so a filter is either valid or empty.
     *
     * @return array<string, string>
     */
    public function filters(Request $request): array
    {
        $filters = [
            'search' => trim($request->string('search')->value()),
            'status' => $this->option($request->string('status')->value(), $this->statusOptions()),
            'from' => $this->date($request->string('from')->value()),
            'to' => $this->date($request->string('to')->value()),
        ];

        foreach ($this->extraFilters() as $filter) {
            $filters[$filter['key']] = $this->option($request->string($filter['key'])->value(), $filter['options']);
        }

        return $filters;
    }

    /**
     * @param  array<string, string>  $filters
     */
    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->ordered($filters)->paginate(self::PER_PAGE)->withQueryString();
    }

    /**
     * Every filtered row, for the CSV export.
     *
     * @param  array<string, string>  $filters
     * @return LazyCollection<int, list<string>>
     */
    public function rows(array $filters): LazyCollection
    {
        return $this->ordered($filters)->lazy(200)->map(fn (Model $model): array => $this->cells($model));
    }

    /**
     * @param  array<string, string>  $filters
     */
    protected function betweenDates(Builder $query, string $column, array $filters): void
    {
        $query
            ->when($filters['from'] !== '', fn (Builder $query) => $query->whereDate($column, '>=', $filters['from']))
            ->when($filters['to'] !== '', fn (Builder $query) => $query->whereDate($column, '<=', $filters['to']));
    }

    protected function money(int $cents): string
    {
        return '$'.number_format($cents / 100, 2);
    }

    protected function formatDate(?CarbonInterface $date): string
    {
        return $date?->format('M j, Y') ?? '—';
    }

    /**
     * @param  array<int|string, string>  $options
     */
    private function option(string $value, array $options): string
    {
        return array_key_exists($value, $options) ? $value : '';
    }

    private function date(string $value): string
    {
        return Carbon::canBeCreatedFromFormat($value, 'Y-m-d') ? $value : '';
    }
}
