import { usePage } from '@inertiajs/react';
import { Download, Search } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { StatCard } from '@/components/snn/stat-card';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useListFilters } from '@/hooks/use-list-filters';
import type { PageMeta } from '@/lib/types';
import { cn, formatCurrency } from '@/lib/utils';

type ReportProps = {
    headers: string[];
    rows: string[][];
    pagination: PageMeta;
    filters: Record<string, string>;
    selects: {
        key: string;
        label: string;
        options: { value: string; label: string }[];
    }[];
    showDates: boolean;
    stats: { label: string; value: string | number }[];
    chart: {
        title: string;
        format: 'number' | 'money';
        data: { label: string; value: number }[];
    };
    exportUrl: string;
};

type Accent = 'brand' | 'gold' | 'success' | 'warning' | 'error' | 'info';

/**
 * Shared layout of the admin reports. The server sends the filtered, paginated
 * rows together with the totals for the whole filtered set.
 */
export function ReportShell({
    url,
    title,
    description,
    cards,
}: {
    url: string;
    title: string;
    description: string;
    cards: { icon: LucideIcon; accent?: Accent }[];
}) {
    const {
        headers,
        rows,
        pagination,
        filters,
        selects,
        showDates,
        stats,
        chart,
        exportUrl,
    } = usePage<ReportProps>().props;
    const list = useListFilters(url, filters);
    const money = chart.format === 'money';
    const hasChartData = chart.data.some((point) => point.value > 0);

    return (
        <AdminPage
            title={title}
            description={description}
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Reports', href: '/admin/reports' },
                { label: title },
            ]}
            actions={
                <ButtonLink
                    href={`${exportUrl}?${new URLSearchParams(filters).toString()}`}
                    external
                    size="sm"
                    leftIcon={<Download className="h-4 w-4" />}
                >
                    Export CSV
                </ButtonLink>
            }
        >
            <div
                className={cn(
                    'mb-6 grid grid-cols-2 gap-4',
                    stats.length > 4 ? 'lg:grid-cols-5' : 'lg:grid-cols-4',
                )}
            >
                {stats.map((stat, i) => (
                    <StatCard
                        key={stat.label}
                        label={stat.label}
                        value={stat.value}
                        icon={cards[i]?.icon}
                        accent={cards[i]?.accent ?? 'brand'}
                    />
                ))}
            </div>

            <Card className="mb-6">
                <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Input
                        aria-label="Search"
                        placeholder="Search..."
                        value={list.values.search}
                        onChange={(e) =>
                            list.update('search', e.target.value, true)
                        }
                        leftIcon={<Search className="h-4 w-4" />}
                    />
                    {selects.map((select) => (
                        <Select
                            key={select.key}
                            aria-label={select.label}
                            value={list.values[select.key] ?? ''}
                            onChange={(e) =>
                                list.update(select.key, e.target.value)
                            }
                        >
                            <option value="">{select.label}</option>
                            {select.options.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </Select>
                    ))}
                    {showDates && (
                        <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row">
                            {(['from', 'to'] as const).map((key) => (
                                <label
                                    key={key}
                                    className="flex flex-1 items-center gap-2 text-sm text-ink/60"
                                >
                                    <span className="w-10 capitalize">
                                        {key}
                                    </span>
                                    <div className="flex-1">
                                        <Input
                                            type="date"
                                            value={list.values[key] ?? ''}
                                            onChange={(e) =>
                                                list.update(key, e.target.value)
                                            }
                                        />
                                    </div>
                                </label>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card className="mb-6">
                <CardHeader>
                    <CardTitle>{chart.title}</CardTitle>
                </CardHeader>
                <CardContent>
                    {hasChartData ? (
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chart.data}>
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        stroke="var(--line-sage)"
                                    />
                                    <XAxis
                                        dataKey="label"
                                        stroke="var(--tone-ink)"
                                        fontSize={12}
                                    />
                                    <YAxis
                                        allowDecimals={money}
                                        stroke="var(--tone-ink)"
                                        fontSize={12}
                                    />
                                    <Tooltip
                                        formatter={(value) =>
                                            money
                                                ? formatCurrency(Number(value))
                                                : Number(value)
                                        }
                                        contentStyle={{
                                            background: 'var(--popover)',
                                            border: '1px solid var(--line-sage)',
                                            borderRadius: 8,
                                        }}
                                    />
                                    <Bar
                                        dataKey="value"
                                        name={money ? 'Amount' : 'Records'}
                                        fill="var(--color-gold)"
                                        radius={[4, 4, 0, 0]}
                                        maxBarSize={72}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <p className="py-6 text-center text-sm text-ink/50">
                            No data to chart yet.
                        </p>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Detailed Records</CardTitle>
                </CardHeader>
                <CardContent>
                    {rows.length > 0 ? (
                        <>
                            <Table headers={headers}>
                                {rows.map((row, i) => (
                                    <TableRow key={i}>
                                        {row.map((cell, j) => (
                                            <TableCell key={j}>
                                                {cell}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                ))}
                            </Table>
                            <Pagination
                                currentPage={pagination.currentPage}
                                totalPages={pagination.lastPage}
                                onPageChange={list.goToPage}
                                totalItems={pagination.total}
                                pageSize={pagination.perPage}
                            />
                        </>
                    ) : (
                        <EmptyState
                            title="No records found"
                            description="Nothing matches these filters yet."
                        />
                    )}
                </CardContent>
            </Card>
        </AdminPage>
    );
}
