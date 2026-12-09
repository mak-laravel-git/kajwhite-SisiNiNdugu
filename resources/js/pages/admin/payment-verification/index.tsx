import { Search, CheckCircle2 } from 'lucide-react';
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
import {
    formatDate,
    formatCurrency,
    contributionStatusLabel,
} from '@/lib/utils';

const PAGE_SIZE = 12;

export default function PaymentVerificationPage() {
    const { data } = useStore();
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('submitted_for_verification');
    const [page, setPage] = useState(1);

    const items = useMemo(() => {
        return data.contributions
            .map((c) => ({
                ...c,
                member: data.members.find((m) => m.id === c.memberId),
                campaign: data.campaigns.find((cp) => cp.id === c.campaignId),
            }))
            .filter((c) => {
                if (status !== 'all' && c.status !== status) {
                    return false;
                }

                if (
                    search &&
                    !c.member?.fullName
                        .toLowerCase()
                        .includes(search.toLowerCase()) &&
                    !c.campaign?.title
                        .toLowerCase()
                        .includes(search.toLowerCase())
                ) {
                    return false;
                }

                return true;
            })
            .sort((a, b) =>
                (b.submittedAt ?? '').localeCompare(a.submittedAt ?? ''),
            );
    }, [data.contributions, data.members, data.campaigns, search, status]);

    const totalPages = Math.ceil(items.length / PAGE_SIZE);
    const paged = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    const pendingCount = items.filter(
        (i) => i.status === 'submitted_for_verification',
    ).length;

    return (
        <AdminPage
            title="Payment Verification"
            description={`${pendingCount} contribution${pendingCount === 1 ? '' : 's'} awaiting verification`}
        >
            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search by member or campaign..."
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
                        className="sm:w-56"
                    >
                        <option value="all">All Statuses</option>
                        <option value="submitted_for_verification">
                            Pending Verification
                        </option>
                        <option value="paid">Verified / Paid</option>
                        <option value="rejected">Rejected</option>
                        <option value="unpaid">Unpaid</option>
                        <option value="overdue">Overdue</option>
                    </Select>
                </CardContent>
            </Card>

            {paged.length > 0 ? (
                <>
                    <Table
                        headers={[
                            'Member',
                            'Campaign',
                            'Amount',
                            'Reference',
                            'Status',
                            'Submitted',
                            '',
                        ]}
                    >
                        {paged.map((c) => (
                            <TableRow key={c.id}>
                                <TableCell className="text-sm font-medium">
                                    {c.member?.fullName ?? '—'}
                                </TableCell>
                                <TableCell className="max-w-[200px] truncate text-xs text-ink/60">
                                    {c.campaign?.title ?? '—'}
                                </TableCell>
                                <TableCell>
                                    {formatCurrency(c.requiredAmount)}
                                </TableCell>
                                <TableCell className="font-mono text-xs">
                                    {c.paymentReference ?? '—'}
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
                                <TableCell>
                                    {c.status ===
                                    'submitted_for_verification' ? (
                                        <ButtonLink
                                            href={`/admin/payment-verification/${c.id}`}
                                            size="sm"
                                        >
                                            Review
                                        </ButtonLink>
                                    ) : (
                                        <ButtonLink
                                            href={`/admin/payment-verification/${c.id}`}
                                            size="sm"
                                            variant="outline"
                                        >
                                            View
                                        </ButtonLink>
                                    )}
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
                    <EmptyState
                        icon={<CheckCircle2 className="h-6 w-6" />}
                        title="No items found"
                        description={
                            status === 'submitted_for_verification'
                                ? 'All payments have been verified.'
                                : 'No contributions match your filters.'
                        }
                    />
                </Card>
            )}
        </AdminPage>
    );
}
