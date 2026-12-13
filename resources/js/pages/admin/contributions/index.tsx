import { usePage } from '@inertiajs/react';
import { CheckCircle2, Clock, Search, Wallet } from 'lucide-react';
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
    contributionStatusLabel,
    formatCurrency,
    formatDate,
} from '@/lib/utils';

type Item = {
    id: string;
    campaignTitle: string;
    memberName: string;
    amountCents: number;
    status: string;
    submittedAt: string | null;
    verifiedAt: string | null;
};

type Props = {
    items: Item[];
    pagination: PageMeta;
    filters: { search: string; status: string };
    pendingCount: number;
    stats: { total: number; pending: number };
};

export default function AdminContributionsPage() {
    const { items, pagination, filters, pendingCount, stats } =
        usePage<Props>().props;
    const list = useListFilters('/admin/contributions', filters);
    const paidCount = items.filter((i) => i.status === 'paid').length;

    return (
        <AdminPage
            title="Contributions"
            description={`${stats.total} total contribution records`}
        >
            <div className="mb-6 grid grid-cols-3 gap-4">
                <StatCard
                    label="Total (page filter)"
                    value={stats.total.toString()}
                    icon={Wallet}
                    accent="brand"
                />
                <StatCard
                    label="Paid (this page)"
                    value={paidCount.toString()}
                    icon={CheckCircle2}
                    accent="success"
                />
                <StatCard
                    label="Pending Verification"
                    value={pendingCount.toString()}
                    icon={Clock}
                    accent="warning"
                />
            </div>

            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search by member or campaign..."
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
                        <option value="unpaid">Unpaid</option>
                        <option value="submitted">Pending</option>
                        <option value="paid">Paid</option>
                        <option value="rejected">Rejected</option>
                        <option value="overdue">Overdue</option>
                    </Select>
                </CardContent>
            </Card>

            {items.length > 0 ? (
                <>
                    <Table
                        headers={[
                            'Member',
                            'Campaign',
                            'Amount',
                            'Status',
                            'Submitted',
                            'Verified',
                            '',
                        ]}
                    >
                        {items.map((c) => (
                            <TableRow key={c.id}>
                                <TableCell className="text-sm font-medium">
                                    {c.memberName}
                                </TableCell>
                                <TableCell className="text-sm">
                                    {c.campaignTitle}
                                </TableCell>
                                <TableCell>
                                    {formatCurrency(c.amountCents / 100)}
                                </TableCell>
                                <TableCell>
                                    <StatusBadge
                                        status={c.status}
                                        labelMap={contributionStatusLabel}
                                    />
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {formatDate(c.submittedAt)}
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {formatDate(c.verifiedAt)}
                                </TableCell>
                                <TableCell>
                                    <ButtonLink
                                        href={`/admin/contributions/${c.id}`}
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
                        title="No contributions"
                        description="No contribution records match your filters."
                    />
                </Card>
            )}
        </AdminPage>
    );
}
