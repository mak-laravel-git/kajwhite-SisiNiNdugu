import { DollarSign } from 'lucide-react';
import React, { useMemo } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { Card } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import Link from '@/components/snn/link';
import { MemberPage } from '@/components/snn/page';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import {
    formatDate,
    formatCurrency,
    distributionStatusLabel,
} from '@/lib/utils';

export default function MemberDistributionsPage() {
    const { user } = useAuth();
    const { data } = useStore();
    const member = user?.memberId
        ? data.members.find((m) => m.id === user.memberId)
        : null;

    // Member sees distributions where they are the recipient
    const distributions = useMemo(() => {
        if (!member) {
            return [];
        }

        return data.distributions
            .filter(
                (d) =>
                    d.recipientName === member.fullName ||
                    (data.campaigns.find((c) => c.id === d.campaignId)
                        ?.claimId &&
                        data.claims.find(
                            (cl) =>
                                cl.id ===
                                data.campaigns.find(
                                    (c) => c.id === d.campaignId,
                                )?.claimId,
                        )?.memberId === member.id),
            )
            .sort((a, b) =>
                (b.distributionDate ?? '').localeCompare(
                    a.distributionDate ?? '',
                ),
            );
    }, [data.distributions, data.campaigns, data.claims, member]);

    if (!member) {
        return null;
    }

    return (
        <MemberPage
            title="Fund Distributions"
            description="Bereavement funds you have received"
        >
            {distributions.length > 0 ? (
                <Table
                    headers={[
                        'Campaign',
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
                                <TableCell className="text-sm">
                                    {campaign && (
                                        <Link
                                            href={`/member/campaigns/${campaign.id}`}
                                            className="text-brand hover:underline"
                                        >
                                            {campaign.title}
                                        </Link>
                                    )}
                                </TableCell>
                                <TableCell className="text-sm">
                                    {formatCurrency(d.totalCollected)}
                                </TableCell>
                                <TableCell className="text-sm">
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
                                    <Link
                                        href={`/member/distributions/${d.id}`}
                                        className="text-xs text-brand hover:underline"
                                    >
                                        View
                                    </Link>
                                </TableCell>
                            </TableRow>
                        );
                    })}
                </Table>
            ) : (
                <Card>
                    <EmptyState
                        icon={<DollarSign className="h-6 w-6" />}
                        title="No distributions yet"
                        description="Bereavement funds distributed to you will appear here."
                    />
                </Card>
            )}
        </MemberPage>
    );
}
