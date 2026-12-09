import { CheckCircle2, Clock, AlertCircle, XCircle } from 'lucide-react';
import React from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { useParams } from '@/components/snn/navigation';
import { AdminPage } from '@/components/snn/page';
import { StatCard } from '@/components/snn/stat-card';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useStore } from '@/lib/store';
import {
    formatDate,
    formatCurrency,
    contributionStatusLabel,
} from '@/lib/utils';

export default function CampaignContributionsPage() {
    const params = useParams();
    const { data } = useStore();
    const campaign = data.campaigns.find((c) => c.id === params.id);

    if (!campaign) {
        return (
            <AdminPage title="Campaign not found">
                <Card>
                    <CardContent className="py-10 text-center">
                        <ButtonLink href="/admin/campaigns" variant="outline">
                            Back to Campaigns
                        </ButtonLink>
                    </CardContent>
                </Card>
            </AdminPage>
        );
    }

    const contributions = data.contributions
        .filter((c) => c.campaignId === campaign.id)
        .map((c) => ({
            ...c,
            member: data.members.find((m) => m.id === c.memberId),
        }));
    const paid = contributions.filter((c) => c.status === 'paid').length;
    const unpaid = contributions.filter((c) => c.status === 'unpaid').length;
    const pending = contributions.filter(
        (c) => c.status === 'submitted_for_verification',
    ).length;
    const overdue = contributions.filter((c) => c.status === 'overdue').length;

    return (
        <AdminPage
            title={`Contributions — ${campaign.title}`}
            description="All member contributions for this campaign"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Campaigns', href: '/admin/campaigns' },
                {
                    label: campaign.title,
                    href: `/admin/campaigns/${campaign.id}`,
                },
                { label: 'Contributions' },
            ]}
        >
            <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard
                    label="Paid"
                    value={paid.toString()}
                    icon={CheckCircle2}
                    accent="success"
                />
                <StatCard
                    label="Pending"
                    value={pending.toString()}
                    icon={Clock}
                    accent="info"
                />
                <StatCard
                    label="Unpaid"
                    value={unpaid.toString()}
                    icon={AlertCircle}
                    accent="warning"
                />
                <StatCard
                    label="Overdue"
                    value={overdue.toString()}
                    icon={XCircle}
                    accent="error"
                />
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>
                        Member Contributions ({contributions.length})
                    </CardTitle>
                </CardHeader>
                <CardContent>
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
                        {contributions.map((c) => (
                            <TableRow key={c.id}>
                                <TableCell className="text-sm font-medium">
                                    {c.member?.fullName ?? '—'}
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
                                <TableCell className="text-xs text-ink/60">
                                    {formatDate(c.verifiedAt)}
                                </TableCell>
                                <TableCell>
                                    {c.status ===
                                    'submitted_for_verification' ? (
                                        <ButtonLink
                                            href={`/admin/payment-verification/${c.id}`}
                                            size="sm"
                                        >
                                            Verify
                                        </ButtonLink>
                                    ) : (
                                        <span className="text-xs text-ink/40">
                                            —
                                        </span>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                    </Table>
                </CardContent>
            </Card>
        </AdminPage>
    );
}
