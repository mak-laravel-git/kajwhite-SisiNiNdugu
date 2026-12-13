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
    dueAt: string | null;
};

type Props = {
    items: Item[];
    pagination: PageMeta;
    filters: { search: string; status: string };
};

export default function AdminOutstandingPage() {
    const { items, pagination, filters } = usePage<Props>().props;
    const list = useListFilters('/admin/outstanding', filters);

    return (
        <AdminPage
            title="Outstanding Contributions"
            description={`${pagination.total} matching records`}
        >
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
                        <option value="unpaid">Unpaid</option>
                        <option value="overdue">Overdue</option>
                        <option value="rejected">Rejected</option>
                        <option value="submitted">Submitted</option>
                        <option value="all">All</option>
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
                            'Deadline',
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
                                    {formatDate(c.dueAt)}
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
                        title="No outstanding contributions"
                        description="No records match the current filters."
                    />
                </Card>
            )}
        </AdminPage>
    );
}
