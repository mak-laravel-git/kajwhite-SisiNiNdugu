import { router, usePage } from '@inertiajs/react';
import { Download, Search, Send } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { Button, ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input, Select } from '@/components/snn/input';
import Link from '@/components/snn/link';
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
    memberProfileId: string;
    memberName: string;
    membershipNumber: number | null;
    membershipStatusLabel: string;
    amountCents: number;
    status: string;
    dueAt: string | null;
    daysOverdue: number;
    canRemind: boolean;
    lastRemindedAt: string | null;
};

type Props = {
    items: Item[];
    pagination: PageMeta;
    filters: { search: string; status: string; campaign: string };
    summary: { records: number; overdue: number; totalCents: number };
    campaigns: { id: string; title: string }[];
};

export default function AdminOutstandingPage() {
    const { items, pagination, filters, summary, campaigns } =
        usePage<Props>().props;
    const list = useListFilters('/admin/outstanding', filters);
    const [reminding, setReminding] = useState<string | null>(null);

    const exportUrl = `/admin/outstanding/export?${new URLSearchParams(filters).toString()}`;

    const remind = (id: string) => {
        router.post(
            `/admin/outstanding/${id}/remind`,
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => setReminding(id),
                onFinish: () => setReminding(null),
            },
        );
    };

    return (
        <AdminPage
            title="Outstanding Contributions"
            description={`${pagination.total} matching records`}
            actions={
                <ButtonLink
                    href={exportUrl}
                    external
                    size="sm"
                    variant="outline"
                    leftIcon={<Download className="h-4 w-4" />}
                >
                    Export CSV
                </ButtonLink>
            }
        >
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <StatCard label="Records" value={summary.records} />
                <StatCard
                    label="Overdue"
                    value={summary.overdue}
                    accent={summary.overdue > 0 ? 'error' : 'brand'}
                />
                <StatCard
                    label="Total amount"
                    value={formatCurrency(summary.totalCents / 100)}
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
                        aria-label="Campaign"
                        value={list.values.campaign}
                        onChange={(e) =>
                            list.update('campaign', e.target.value)
                        }
                        className="sm:w-56"
                    >
                        <option value="">All campaigns</option>
                        {campaigns.map((campaign) => (
                            <option key={campaign.id} value={campaign.id}>
                                {campaign.title}
                            </option>
                        ))}
                    </Select>
                    <Select
                        aria-label="Status"
                        value={list.values.status}
                        onChange={(e) => list.update('status', e.target.value)}
                        className="sm:w-52"
                    >
                        <option value="outstanding">All outstanding</option>
                        <option value="overdue">Overdue</option>
                        <option value="unpaid">Unpaid</option>
                        <option value="rejected">Rejected</option>
                        <option value="submitted">Pending verification</option>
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
                            'Days overdue',
                            '',
                        ]}
                    >
                        {items.map((c) => (
                            <TableRow key={c.id}>
                                <TableCell className="text-sm">
                                    <Link
                                        href={`/admin/members/${c.memberProfileId}`}
                                        className="font-medium text-brand hover:underline"
                                    >
                                        {c.memberName}
                                    </Link>
                                    <span className="block text-xs text-ink/50">
                                        {c.membershipNumber
                                            ? `#${c.membershipNumber} · `
                                            : ''}
                                        {c.membershipStatusLabel}
                                    </span>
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
                                <TableCell
                                    className={
                                        c.daysOverdue > 0
                                            ? 'text-sm font-medium text-error'
                                            : 'text-sm text-ink/50'
                                    }
                                >
                                    {c.daysOverdue > 0 ? c.daysOverdue : '—'}
                                </TableCell>
                                <TableCell>
                                    <div className="flex justify-end gap-2">
                                        {c.status !== 'submitted' && (
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                disabled={
                                                    !c.canRemind ||
                                                    reminding !== null
                                                }
                                                title={
                                                    c.lastRemindedAt
                                                        ? `Last reminded ${formatDate(c.lastRemindedAt)}`
                                                        : undefined
                                                }
                                                onClick={() => remind(c.id)}
                                                leftIcon={
                                                    <Send className="h-3.5 w-3.5" />
                                                }
                                            >
                                                {c.canRemind
                                                    ? 'Remind'
                                                    : 'Reminded'}
                                            </Button>
                                        )}
                                        <ButtonLink
                                            href={`/admin/contributions/${c.id}`}
                                            size="sm"
                                            variant="outline"
                                        >
                                            View
                                        </ButtonLink>
                                    </div>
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
