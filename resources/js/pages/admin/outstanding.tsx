import { AlertCircle, DollarSign, Clock } from 'lucide-react';
import React, { useMemo } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import { StatCard } from '@/components/snn/stat-card';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useStore } from '@/lib/store';
import {
    formatDate,
    formatCurrency,
    contributionStatusLabel,
    daysUntil,
} from '@/lib/utils';

export default function AdminOutstandingPage() {
    const { data } = useStore();

    const outstanding = useMemo(() => {
        return data.contributions
            .filter((c) => c.status === 'unpaid' || c.status === 'overdue')
            .map((c) => ({
                ...c,
                member: data.members.find((m) => m.id === c.memberId),
                campaign: data.campaigns.find((cp) => cp.id === c.campaignId),
            }))
            .sort((a, b) =>
                (a.campaign?.deadline ?? '').localeCompare(
                    b.campaign?.deadline ?? '',
                ),
            );
    }, [data.contributions, data.members, data.campaigns]);

    const totalOutstanding = outstanding.reduce(
        (s, c) => s + c.requiredAmount,
        0,
    );
    const overdueCount = outstanding.filter(
        (c) => c.status === 'overdue',
    ).length;

    return (
        <AdminPage
            title="Outstanding Contributions"
            description={`${outstanding.length} outstanding · ${overdueCount} overdue`}
        >
            <div className="mb-6 grid grid-cols-3 gap-4">
                <StatCard
                    label="Outstanding Total"
                    value={outstanding.length.toString()}
                    icon={AlertCircle}
                    accent="warning"
                />
                <StatCard
                    label="Total Amount"
                    value={formatCurrency(totalOutstanding)}
                    icon={DollarSign}
                    accent="error"
                />
                <StatCard
                    label="Overdue"
                    value={overdueCount.toString()}
                    icon={Clock}
                    accent="error"
                />
            </div>
            <Card>
                <CardContent>
                    <Table
                        headers={[
                            'Member',
                            'Campaign',
                            'Required',
                            'Deadline',
                            'Days Overdue',
                            'Status',
                            '',
                        ]}
                    >
                        {outstanding.slice(0, 30).map((c) => {
                            const daysOverdue = c.campaign
                                ? -daysUntil(c.campaign.deadline)
                                : 0;

                            return (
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
                                    <TableCell className="text-xs text-ink/60">
                                        {formatDate(c.campaign?.deadline)}
                                    </TableCell>
                                    <TableCell className="text-xs">
                                        {daysOverdue > 0
                                            ? `${daysOverdue} days`
                                            : '—'}
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge
                                            status={c.status}
                                            labelMap={contributionStatusLabel}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <ButtonLink
                                            href={`/admin/members/${c.member?.id}`}
                                            size="sm"
                                            variant="outline"
                                        >
                                            View
                                        </ButtonLink>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </Table>
                    {outstanding.length > 30 && (
                        <p className="mt-3 text-center text-xs text-ink/50">
                            Showing 30 of {outstanding.length}
                        </p>
                    )}
                </CardContent>
            </Card>
        </AdminPage>
    );
}
