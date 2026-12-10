import { usePage } from '@inertiajs/react';
import { Gift, Plus, Search } from 'lucide-react';
import React from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useListFilters } from '@/hooks/use-list-filters';
import type { Claim, PageMeta } from '@/lib/types';
import { formatDate, claimStatusLabel } from '@/lib/utils';

type Props = {
    items: Claim[];
    pagination: PageMeta;
    filters: { search: string; status: string };
    statusCounts: Record<string, number>;
};

export default function AdminClaimsPage() {
    const { items, pagination, filters, statusCounts } = usePage<Props>().props;
    const list = useListFilters('/admin/claims', filters);
    const open =
        (statusCounts.submitted ?? 0) +
        (statusCounts.under_review ?? 0) +
        (statusCounts.additional_info_required ?? 0);

    return (
        <AdminPage
            title="Bereavement Claims"
            description={`${Object.values(statusCounts).reduce((a, b) => a + b, 0)} total claims · ${open} awaiting action`}
            actions={
                <ButtonLink
                    href="/admin/claims/create"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                >
                    Create Claim
                </ButtonLink>
            }
        >
            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search by deceased, member or reference..."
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
                        className="sm:w-56"
                    >
                        <option value="all">All Statuses</option>
                        {Object.entries(claimStatusLabel)
                            .filter(([v]) => v !== 'draft')
                            .map(([v, l]) => (
                                <option key={v} value={v}>
                                    {l}
                                    {statusCounts[v]
                                        ? ` (${statusCounts[v]})`
                                        : ''}
                                </option>
                            ))}
                    </Select>
                </CardContent>
            </Card>

            {items.length > 0 ? (
                <>
                    <Table
                        headers={[
                            'Reference',
                            'Member',
                            'Deceased',
                            'Relationship',
                            'Submitted',
                            'Status',
                            '',
                        ]}
                    >
                        {items.map((c) => (
                            <TableRow key={c.id}>
                                <TableCell className="font-mono text-xs text-brand">
                                    {c.claimReference}
                                </TableCell>
                                <TableCell className="text-sm font-medium">
                                    {c.memberName}
                                </TableCell>
                                <TableCell className="text-sm">
                                    {c.deceasedName}
                                </TableCell>
                                <TableCell className="text-xs capitalize">
                                    {c.relationship}
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {formatDate(c.submittedAt)}
                                </TableCell>
                                <TableCell>
                                    <StatusBadge
                                        status={c.status}
                                        labelMap={claimStatusLabel}
                                    />
                                </TableCell>
                                <TableCell>
                                    <ButtonLink
                                        href={`/admin/claims/${c.id}`}
                                        size="sm"
                                        variant="outline"
                                    >
                                        Review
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
                        icon={<Gift className="h-6 w-6" />}
                        title="No claims"
                        description="No claims match your filters."
                    />
                </Card>
            )}
        </AdminPage>
    );
}
