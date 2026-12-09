import { Search } from 'lucide-react';
import React, { useState, useMemo } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input, Select } from '@/components/snn/input';
import Link from '@/components/snn/link';
import { MemberPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import {
    formatDate,
    formatCurrency,
    contributionStatusLabel,
} from '@/lib/utils';

const PAGE_SIZE = 10;

export default function ContributionsPage() {
    const { user } = useAuth();
    const { data } = useStore();
    const member = user?.memberId
        ? data.members.find((m) => m.id === user.memberId)
        : null;
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');
    const [page, setPage] = useState(1);

    const myContributions = useMemo(() => {
        if (!member) {
            return [];
        }

        return data.contributions
            .filter((c) => c.memberId === member.id)
            .map((c) => ({
                ...c,
                campaign: data.campaigns.find((cp) => cp.id === c.campaignId),
            }))
            .sort((a, b) =>
                (
                    b.submittedAt ??
                    b.campaign?.announcementDate ??
                    ''
                ).localeCompare(
                    a.submittedAt ?? a.campaign?.announcementDate ?? '',
                ),
            );
    }, [data.contributions, data.campaigns, member]);

    const filtered = useMemo(() => {
        return myContributions.filter((c) => {
            if (status !== 'all' && c.status !== status) {
                return false;
            }

            if (
                search &&
                !c.campaign?.title.toLowerCase().includes(search.toLowerCase())
            ) {
                return false;
            }

            return true;
        });
    }, [myContributions, search, status]);

    const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
    const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    if (!member) {
        return null;
    }

    return (
        <MemberPage
            title="My Contributions"
            description="All your campaign contributions"
            actions={
                <ButtonLink
                    href="/member/outstanding"
                    variant="outline"
                    size="sm"
                >
                    View Outstanding
                </ButtonLink>
            }
        >
            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search by campaign..."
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
                        <option value="paid">Paid</option>
                        <option value="unpaid">Unpaid</option>
                        <option value="submitted_for_verification">
                            Pending Verification
                        </option>
                        <option value="overdue">Overdue</option>
                        <option value="rejected">Rejected</option>
                    </Select>
                </CardContent>
            </Card>

            {paged.length > 0 ? (
                <>
                    <Table
                        headers={[
                            'Campaign',
                            'Amount',
                            'Status',
                            'Submitted',
                            'Verified',
                            'Receipt',
                            '',
                        ]}
                    >
                        {paged.map((c) => (
                            <TableRow key={c.id}>
                                <TableCell>
                                    {c.campaign && (
                                        <Link
                                            href={`/member/campaigns/${c.campaignId}`}
                                            className="text-sm font-medium text-brand hover:underline"
                                        >
                                            {c.campaign.title}
                                        </Link>
                                    )}
                                </TableCell>
                                <TableCell>
                                    {formatCurrency(c.requiredAmount)}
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
                                    {c.receiptId ? (
                                        <Link
                                            href={`/member/receipts/${c.receiptId}`}
                                            className="text-xs text-brand hover:underline"
                                        >
                                            View
                                        </Link>
                                    ) : (
                                        <span className="text-xs text-ink/40">
                                            —
                                        </span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    {c.campaign && (
                                        <Link
                                            href={`/member/campaigns/${c.campaignId}`}
                                            className="text-xs text-brand hover:underline"
                                        >
                                            Details
                                        </Link>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                    </Table>
                    <Pagination
                        currentPage={page}
                        totalPages={totalPages}
                        onPageChange={setPage}
                        totalItems={filtered.length}
                        pageSize={PAGE_SIZE}
                    />
                </>
            ) : (
                <Card>
                    <EmptyState
                        title="No contributions found"
                        description="You don't have any contribution records matching your filters."
                    />
                </Card>
            )}
        </MemberPage>
    );
}
