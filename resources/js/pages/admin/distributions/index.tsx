import { usePage } from '@inertiajs/react';
import { CheckCircle2, Clock, DollarSign, Plus, Search } from 'lucide-react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { StatCard } from '@/components/snn/stat-card';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useListFilters } from '@/hooks/use-list-filters';
import type { PageMeta } from '@/lib/types';
import {
    distributionStatusLabel,
    formatCurrency,
    formatDate,
} from '@/lib/utils';

type Item = {
    id: string;
    campaignTitle: string;
    recipientName: string;
    totalCollectedCents: number;
    administrativeFeeCents: number;
    distributionAmountCents: number;
    status: string;
    distributionDate: string | null;
};

type Props = {
    items: Item[];
    pagination: PageMeta;
    filters: { search: string; status: string };
    stats: {
        totalDistributedCents: number;
        pendingCount: number;
        reconciledCount: number;
    };
};

export default function AdminDistributionsPage() {
    const { items, pagination, filters, stats } = usePage<Props>().props;
    const list = useListFilters('/admin/distributions', filters);

    return (
        <AdminPage
            title="Fund Distribution"
            description="Bereavement fund distributions"
            actions={
                <ButtonLink
                    href="/admin/distributions/create"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                >
                    Record Distribution
                </ButtonLink>
            }
        >
            <div className="mb-6 grid grid-cols-3 gap-4">
                <StatCard
                    label="Total Distributed"
                    value={formatCurrency(stats.totalDistributedCents / 100)}
                    icon={DollarSign}
                    accent="success"
                />
                <StatCard
                    label="Pending"
                    value={stats.pendingCount.toString()}
                    icon={Clock}
                    accent="warning"
                />
                <StatCard
                    label="Reconciled"
                    value={stats.reconciledCount.toString()}
                    icon={CheckCircle2}
                    accent="success"
                />
            </div>

            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search campaign or recipient..."
                            value={list.values.search}
                            onChange={(e) =>
                                list.update('search', e.target.value, true)
                            }
                            className="pl-10"
                        />
                    </div>
                    <Select
                        value={list.values.status}
                        onChange={(e) => list.update('status', e.target.value)}
                        className="sm:w-48"
                    >
                        <option value="all">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="ready_for_distribution">
                            Ready for Distribution
                        </option>
                        <option value="distributed">Distributed</option>
                        <option value="reconciled">Reconciled</option>
                    </Select>
                </CardContent>
            </Card>

            {items.length > 0 ? (
                <>
                    <Table
                        headers={[
                            'Campaign',
                            'Recipient',
                            'Collected',
                            'Admin Fee',
                            'Distribution',
                            'Status',
                            'Date',
                            '',
                        ]}
                    >
                        {items.map((d) => (
                            <TableRow key={d.id}>
                                <TableCell className="max-w-[160px] truncate text-xs text-ink/60">
                                    {d.campaignTitle}
                                </TableCell>
                                <TableCell className="text-sm font-medium">
                                    {d.recipientName}
                                </TableCell>
                                <TableCell>
                                    {formatCurrency(
                                        d.totalCollectedCents / 100,
                                    )}
                                </TableCell>
                                <TableCell>
                                    {formatCurrency(
                                        d.administrativeFeeCents / 100,
                                    )}
                                </TableCell>
                                <TableCell className="font-medium">
                                    {formatCurrency(
                                        d.distributionAmountCents / 100,
                                    )}
                                </TableCell>
                                <TableCell>
                                    <StatusBadge
                                        status={d.status}
                                        labelMap={distributionStatusLabel}
                                    />
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {formatDate(d.distributionDate)}
                                </TableCell>
                                <TableCell>
                                    <ButtonLink
                                        href={`/admin/distributions/${d.id}`}
                                        size="sm"
                                        variant="outline"
                                    >
                                        View
                                    </ButtonLink>
                                </TableCell>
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
                <Card>
                    <EmptyState
                        title="No distributions"
                        description="Record a distribution after campaign contributions are verified."
                    />
                </Card>
            )}
        </AdminPage>
    );
}
