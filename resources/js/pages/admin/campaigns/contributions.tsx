import { router, usePage } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { StatCard } from '@/components/snn/stat-card';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import type { PageMeta } from '@/lib/types';
import {
    contributionStatusLabel,
    formatCurrency,
    formatDate,
} from '@/lib/utils';

type ContributionItem = {
    id: string;
    amountCents: number;
    status: string;
    submittedAt: string | null;
    verifiedAt: string | null;
    member: {
        id: string;
        fullName: string;
        membershipNumber: number | null;
    };
};

type Props = {
    campaign: { id: string; title: string };
    contributions: ContributionItem[];
    pagination: PageMeta;
    stats: {
        paid: number;
        unpaid: number;
        pending: number;
        overdue: number;
        rejected: number;
    };
};

export default function CampaignContributionsPage() {
    const { campaign, contributions, pagination, stats } =
        usePage<Props>().props;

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
                    value={stats.paid.toString()}
                    icon={CheckCircle2}
                    accent="success"
                />
                <StatCard
                    label="Pending"
                    value={stats.pending.toString()}
                    icon={Clock}
                    accent="info"
                />
                <StatCard
                    label="Unpaid / Overdue"
                    value={(stats.unpaid + stats.overdue).toString()}
                    icon={AlertCircle}
                    accent="warning"
                />
                <StatCard
                    label="Rejected"
                    value={stats.rejected.toString()}
                    icon={XCircle}
                    accent="error"
                />
            </div>

            <Card>
                <CardContent>
                    <Table
                        headers={[
                            'Member',
                            'Amount',
                            'Status',
                            'Submitted',
                            'Verified',
                            '',
                        ]}
                    >
                        {contributions.map((c) => (
                            <TableRow key={c.id}>
                                <TableCell className="text-sm font-medium">
                                    {c.member.fullName}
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
                                    {formatDate(c.submittedAt)}
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {formatDate(c.verifiedAt)}
                                </TableCell>
                                <TableCell>
                                    <ButtonLink
                                        href={
                                            c.status === 'submitted'
                                                ? `/admin/payment-verification/${c.id}`
                                                : `/admin/contributions/${c.id}`
                                        }
                                        size="sm"
                                        variant="outline"
                                    >
                                        {c.status === 'submitted'
                                            ? 'Review'
                                            : 'View'}
                                    </ButtonLink>
                                </TableCell>
                            </TableRow>
                        ))}
                    </Table>
                    <Pagination
                        currentPage={pagination.currentPage}
                        totalPages={pagination.lastPage}
                        onPageChange={(page) =>
                            router.get(
                                `/admin/campaigns/${campaign.id}/contributions`,
                                { page },
                                { preserveScroll: true },
                            )
                        }
                        totalItems={pagination.total}
                        pageSize={pagination.perPage}
                    />
                </CardContent>
            </Card>
        </AdminPage>
    );
}
