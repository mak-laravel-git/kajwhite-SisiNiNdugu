import { usePage } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useListFilters } from '@/hooks/use-list-filters';
import type { PageMeta } from '@/lib/types';
import { formatCurrency, formatDate, joiningFeeStatusLabel } from '@/lib/utils';

type JoiningFeeListItem = {
    id: string;
    memberProfileId: string;
    memberName: string;
    label: string;
    dueDate: string | null;
    isOverdue: boolean;
    amountCents: number;
    status: string;
    paymentReference: string | null;
    submittedAt: string | null;
    verifiedAt: string | null;
};

type Props = {
    items: JoiningFeeListItem[];
    pagination: PageMeta;
    filters: { search: string; status: string };
    pendingCount: number;
};

export default function AdminJoiningFeesPage() {
    const { items, pagination, filters, pendingCount } = usePage<Props>().props;
    const list = useListFilters('/admin/joining-fees', filters);
    const search = list.values.search;
    const status = list.values.status;

    return (
        <AdminPage
            title="Membership Fees"
            description={`${pendingCount} pending verification`}
        >
            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search by member..."
                            value={search}
                            onChange={(e) =>
                                list.update('search', e.target.value, true)
                            }
                            className="pl-10"
                        />
                    </div>
                    <Select
                        value={status}
                        onChange={(e) => list.update('status', e.target.value)}
                        className="sm:w-48"
                    >
                        <option value="all">All Statuses</option>
                        <option value="unpaid">Unpaid</option>
                        <option value="submitted">Pending</option>
                        <option value="verified">Paid</option>
                        <option value="overdue">Overdue</option>
                        <option value="rejected">Rejected</option>
                        <option value="exempt">Exempt</option>
                    </Select>
                </CardContent>
            </Card>

            {items.length > 0 ? (
                <>
                    <Table
                        headers={[
                            'Member',
                            'Fee',
                            'Due',
                            'Amount',
                            'Reference',
                            'Status',
                            'Submitted',
                            'Paid on',
                            '',
                        ]}
                    >
                        {items.map((j) => (
                            <TableRow key={j.id}>
                                <TableCell className="text-sm font-medium">
                                    {j.memberName}
                                </TableCell>
                                <TableCell className="text-sm">
                                    {j.label}
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {formatDate(j.dueDate)}
                                </TableCell>
                                <TableCell>
                                    {formatCurrency(j.amountCents / 100)}
                                </TableCell>
                                <TableCell className="font-mono text-xs">
                                    {j.paymentReference ?? '—'}
                                </TableCell>
                                <TableCell>
                                    <StatusBadge
                                        status={
                                            j.isOverdue ? 'overdue' : j.status
                                        }
                                        labelMap={joiningFeeStatusLabel}
                                    />
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {formatDate(j.submittedAt)}
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {formatDate(j.verifiedAt)}
                                </TableCell>
                                <TableCell>
                                    <ButtonLink
                                        href={`/admin/joining-fees/${j.id}`}
                                        size="sm"
                                        variant="outline"
                                    >
                                        {j.status === 'submitted'
                                            ? 'Review'
                                            : 'View'}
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
                    <EmptyState title="No membership fees found" />
                </Card>
            )}
        </AdminPage>
    );
}
