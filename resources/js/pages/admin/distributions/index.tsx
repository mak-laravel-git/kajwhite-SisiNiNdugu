import { Plus } from 'lucide-react';
import { DollarSign, CheckCircle2, Clock } from 'lucide-react';
import React from 'react';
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
    distributionStatusLabel,
} from '@/lib/utils';

export default function AdminDistributionsPage() {
    const { data } = useStore();
    const distributions = data.distributions;

    const totalDistributed = distributions
        .filter((d) => d.status === 'distributed' || d.status === 'reconciled')
        .reduce((s, d) => s + d.distributedAmount, 0);
    const pending = distributions.filter((d) => d.status === 'pending').length;
    const completed = distributions.filter(
        (d) => d.status === 'reconciled',
    ).length;

    return (
        <AdminPage
            title="Fund Distribution"
            description="Bereavement fund distributions"
            actions={
                <ButtonLink
                    href="/admin/distributions/create"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                >
                    Record Distribution
                </ButtonLink>
            }
        >
            <div className="mb-6 grid grid-cols-3 gap-4">
                <StatCard
                    label="Total Distributed"
                    value={formatCurrency(totalDistributed)}
                    icon={DollarSign}
                    accent="success"
                />
                <StatCard
                    label="Pending"
                    value={pending.toString()}
                    icon={Clock}
                    accent="warning"
                />
                <StatCard
                    label="Reconciled"
                    value={completed.toString()}
                    icon={CheckCircle2}
                    accent="success"
                />
            </div>
            <Card>
                <CardContent>
                    <Table
                        headers={[
                            'Campaign',
                            'Recipient',
                            'Collected',
                            'Admin Fee',
                            'Distribution',
                            'Status',
                            'Date',
                            '',
                        ]}
                    >
                        {distributions.map((d) => {
                            const campaign = data.campaigns.find(
                                (c) => c.id === d.campaignId,
                            );

                            return (
                                <TableRow key={d.id}>
                                    <TableCell className="max-w-[160px] truncate text-xs text-ink/60">
                                        {campaign?.title ?? '—'}
                                    </TableCell>
                                    <TableCell className="text-sm font-medium">
                                        {d.recipientName}
                                    </TableCell>
                                    <TableCell>
                                        {formatCurrency(d.totalCollected)}
                                    </TableCell>
                                    <TableCell>
                                        {formatCurrency(d.administrativeFee)}
                                    </TableCell>
                                    <TableCell className="font-medium">
                                        {formatCurrency(d.distributionAmount)}
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge
                                            status={d.status}
                                            labelMap={distributionStatusLabel}
                                        />
                                    </TableCell>
                                    <TableCell className="text-xs text-ink/60">
                                        {formatDate(d.distributionDate)}
                                    </TableCell>
                                    <TableCell>
                                        <ButtonLink
                                            href={`/admin/distributions/${d.id}`}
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
                </CardContent>
            </Card>
        </AdminPage>
    );
}
