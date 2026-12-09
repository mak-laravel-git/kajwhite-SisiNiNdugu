import { Search } from 'lucide-react';
import React, { useState, useMemo } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useStore } from '@/lib/store';
import { formatDate, formatCurrency } from '@/lib/utils';

const PAGE_SIZE = 12;
const JF_LABELS: Record<string, string> = {
    unpaid: 'Unpaid',
    submitted_for_verification: 'Pending',
    verified: 'Verified',
    rejected: 'Rejected',
    exempt: 'Exempt',
};

export default function AdminJoiningFeesPage() {
    const { data } = useStore();
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');
    const [page, setPage] = useState(1);

    const items = useMemo(() => {
        return data.joiningFees
            .map((j) => ({
                ...j,
                member: data.members.find((m) => m.id === j.memberId),
            }))
            .filter((j) => {
                if (status !== 'all' && j.status !== status) {
                    return false;
                }

                if (
                    search &&
                    !j.member?.fullName
                        .toLowerCase()
                        .includes(search.toLowerCase())
                ) {
                    return false;
                }

                return true;
            });
    }, [data.joiningFees, data.members, search, status]);

    const totalPages = Math.ceil(items.length / PAGE_SIZE);
    const paged = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    const pendingCount = items.filter(
        (i) => i.status === 'submitted_for_verification',
    ).length;

    return (
        <AdminPage
            title="Joining Fees"
            description={`${pendingCount} pending verification`}
        >
            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search by member..."
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            className="pl-10"
                        />
                    </div>
                    <Select
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            setPage(1);
                        }}
                        className="sm:w-48"
                    >
                        <option value="all">All Statuses</option>
                        <option value="unpaid">Unpaid</option>
                        <option value="submitted_for_verification">
                            Pending
                        </option>
                        <option value="verified">Verified</option>
                        <option value="rejected">Rejected</option>
                        <option value="exempt">Exempt</option>
                    </Select>
                </CardContent>
            </Card>

            {paged.length > 0 ? (
                <>
                    <Table
                        headers={[
                            'Member',
                            'Amount',
                            'Reference',
                            'Status',
                            'Submitted',
                            'Verified',
                            '',
                        ]}
                    >
                        {paged.map((j) => (
                            <TableRow key={j.id}>
                                <TableCell className="text-sm font-medium">
                                    {j.member?.fullName ?? '—'}
                                </TableCell>
                                <TableCell>
                                    {formatCurrency(j.amount)}
                                </TableCell>
                                <TableCell className="font-mono text-xs">
                                    {j.paymentReference ?? '—'}
                                </TableCell>
                                <TableCell>
                                    <StatusBadge
                                        status={j.status}
                                        labelMap={JF_LABELS}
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
                                        {j.status ===
                                        'submitted_for_verification'
                                            ? 'Review'
                                            : 'View'}
                                    </ButtonLink>
                                </TableCell>
                            </TableRow>
                        ))}
                    </Table>
                    <Pagination
                        currentPage={page}
                        totalPages={totalPages}
                        onPageChange={setPage}
                        totalItems={items.length}
                        pageSize={PAGE_SIZE}
                    />
                </>
            ) : (
                <Card>
                    <EmptyState title="No joining fees found" />
                </Card>
            )}
        </AdminPage>
    );
}
