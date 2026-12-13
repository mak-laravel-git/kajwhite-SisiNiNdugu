import { usePage } from '@inertiajs/react';
import { FilePenLine, Search } from 'lucide-react';
import React from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { Table, TableCell, TableRow } from '@/components/snn/table';
import { useListFilters } from '@/hooks/use-list-filters';
import type { PageMeta } from '@/lib/types';
import { formatDateTime } from '@/lib/utils';

type ChangeRequestItem = {
    id: string;
    status: string;
    message: string;
    submittedAt: string | null;
    member: {
        id: string;
        fullName: string;
        email: string;
        membershipNumber: number | null;
    };
};

type Props = {
    items: ChangeRequestItem[];
    pagination: PageMeta;
    filters: { search: string; status: string };
};

const statusLabel: Record<string, string> = {
    pending: 'Pending',
    applied: 'Applied',
    declined: 'Declined',
};

export default function AdminChangeRequestsIndexPage() {
    const { items, pagination, filters } = usePage<Props>().props;
    const list = useListFilters('/admin/change-requests', filters);

    return (
        <AdminPage
            title="Change Requests"
            description="Review member requests to update profile, family, or next of kin"
        >
            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search by name or email..."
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
                        <option value="pending">Pending</option>
                        <option value="applied">Applied</option>
                        <option value="declined">Declined</option>
                        <option value="all">All</option>
                    </Select>
                </CardContent>
            </Card>

            {items.length === 0 ? (
                <EmptyState
                    icon={<FilePenLine className="h-6 w-6" />}
                    title="No change requests"
                    description="Submitted membership info change requests will appear here."
                />
            ) : (
                <>
                    <Table
                        headers={[
                            'Member',
                            'Email',
                            'Submitted',
                            'Status',
                            '',
                        ]}
                    >
                        {items.map((row) => (
                            <TableRow key={row.id}>
                                <TableCell>
                                    <div className="text-sm font-medium">
                                        {row.member.fullName}
                                    </div>
                                    {row.member.membershipNumber != null && (
                                        <div className="text-xs text-ink/50">
                                            #{row.member.membershipNumber}
                                        </div>
                                    )}
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {row.member.email}
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {row.submittedAt
                                        ? formatDateTime(row.submittedAt)
                                        : '—'}
                                </TableCell>
                                <TableCell>
                                    <StatusBadge
                                        status={row.status}
                                        labelMap={statusLabel}
                                    />
                                </TableCell>
                                <TableCell className="text-right">
                                    <ButtonLink
                                        href={`/admin/change-requests/${row.id}`}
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
            )}
        </AdminPage>
    );
}
