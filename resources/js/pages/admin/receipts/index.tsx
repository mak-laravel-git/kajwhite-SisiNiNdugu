import { usePage } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useListFilters } from '@/hooks/use-list-filters';
import type { PageMeta } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/utils';

type Item = {
    id: string;
    receiptNumber: string;
    label: string;
    type: string;
    amountCents: number;
    memberName: string;
    zelleReference: string | null;
    paidAt: string | null;
    verifiedAt: string | null;
};

type Props = {
    items: Item[];
    pagination: PageMeta;
    filters: { search: string };
};

export default function AdminReceiptsPage() {
    const { items, pagination, filters } = usePage<Props>().props;
    const list = useListFilters('/admin/receipts', filters);

    return (
        <AdminPage
            title="Receipts"
            description={`${pagination.total} verified payment receipts`}
        >
            <Card className="mb-6">
                <CardContent>
                    <div className="relative">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search by receipt #, member, or label..."
                            value={list.values.search}
                            onChange={(e) =>
                                list.update('search', e.target.value, true)
                            }
                            className="pl-10"
                        />
                    </div>
                </CardContent>
            </Card>

            {items.length > 0 ? (
                <>
                    <Table
                        headers={[
                            'Receipt #',
                            'Member',
                            'Description',
                            'Amount',
                            'Paid',
                            'Verified',
                            '',
                        ]}
                    >
                        {items.map((r) => (
                            <TableRow key={r.id}>
                                <TableCell className="font-mono text-xs font-medium text-brand">
                                    {r.receiptNumber}
                                </TableCell>
                                <TableCell className="text-sm">
                                    {r.memberName}
                                </TableCell>
                                <TableCell className="text-sm">
                                    {r.label}
                                </TableCell>
                                <TableCell>
                                    {formatCurrency(r.amountCents / 100)}
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {formatDate(r.paidAt)}
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {formatDate(r.verifiedAt)}
                                </TableCell>
                                <TableCell>
                                    <ButtonLink
                                        href={`/admin/receipts/${r.id}`}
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
                        title="No receipts"
                        description="Verified payments will appear here."
                    />
                </Card>
            )}
        </AdminPage>
    );
}
