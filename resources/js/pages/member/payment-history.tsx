import { Wallet, CheckCircle2, TrendingUp } from 'lucide-react';
import React, { useMemo } from 'react';
import { Card } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import Link from '@/components/snn/link';
import { MemberPage } from '@/components/snn/page';
import { StatCard } from '@/components/snn/stat-card';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import { formatDate, formatCurrency } from '@/lib/utils';

export default function PaymentHistoryPage() {
    const { user } = useAuth();
    const { data } = useStore();
    const member = user?.memberId
        ? data.members.find((m) => m.id === user.memberId)
        : null;

    const history = useMemo(() => {
        if (!member) {
            return [];
        }

        const contribs = data.contributions
            .filter((c) => c.memberId === member.id && c.status === 'paid')
            .map((c) => ({
                ...c,
                campaign: data.campaigns.find((cp) => cp.id === c.campaignId),
                type: 'Campaign Contribution' as const,
            }));
        const jf = data.joiningFees.find((j) => j.id === member.joiningFeeId);
        const jfEntry =
            jf && jf.status === 'verified'
                ? [
                      {
                          id: jf.id,
                          campaignId: '',
                          memberId: member.id,
                          requiredAmount: jf.amount,
                          status: 'paid' as const,
                          paymentReference: jf.paymentReference ?? '',
                          submittedAt: jf.submittedAt,
                          verifiedAt: jf.verifiedAt,
                          verifiedBy: jf.verifiedBy,
                          rejectionReason: null,
                          receiptId: jf.receiptId,
                          campaign: undefined,
                          type: 'Joining Fee' as const,
                      },
                  ]
                : [];

        return [...contribs, ...jfEntry].sort((a, b) =>
            (b.verifiedAt ?? '').localeCompare(a.verifiedAt ?? ''),
        );
    }, [data.contributions, data.campaigns, data.joiningFees, member]);

    if (!member) {
        return null;
    }

    const totalPaid = history.reduce((sum, h) => sum + h.requiredAmount, 0);

    return (
        <MemberPage
            title="Payment History"
            description="All your verified payments"
        >
            <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
                <StatCard
                    label="Total Paid"
                    value={formatCurrency(totalPaid)}
                    icon={Wallet}
                    accent="success"
                />
                <StatCard
                    label="Total Payments"
                    value={history.length.toString()}
                    icon={CheckCircle2}
                    accent="brand"
                />
                <StatCard
                    label="Average Payment"
                    value={
                        history.length > 0
                            ? formatCurrency(totalPaid / history.length)
                            : '$0'
                    }
                    icon={TrendingUp}
                    accent="info"
                />
            </div>

            {history.length > 0 ? (
                <Table
                    headers={[
                        'Description',
                        'Type',
                        'Amount',
                        'Payment Date',
                        'Verification Date',
                        'Reference',
                        'Receipt',
                    ]}
                >
                    {history.map((h) => (
                        <TableRow key={h.id}>
                            <TableCell className="text-sm">
                                {h.campaign ? (
                                    <Link
                                        href={`/member/campaigns/${h.campaignId}`}
                                        className="text-brand hover:underline"
                                    >
                                        {h.campaign.title}
                                    </Link>
                                ) : (
                                    <span className="font-medium">
                                        Joining Fee
                                    </span>
                                )}
                            </TableCell>
                            <TableCell className="text-xs text-ink/60">
                                {h.type}
                            </TableCell>
                            <TableCell className="font-medium">
                                {formatCurrency(h.requiredAmount)}
                            </TableCell>
                            <TableCell className="text-xs text-ink/60">
                                {formatDate(h.submittedAt)}
                            </TableCell>
                            <TableCell className="text-xs text-ink/60">
                                {formatDate(h.verifiedAt)}
                            </TableCell>
                            <TableCell className="text-xs text-ink/60">
                                {h.paymentReference ?? '—'}
                            </TableCell>
                            <TableCell>
                                {h.receiptId ? (
                                    <Link
                                        href={`/member/receipts/${h.receiptId}`}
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
                        </TableRow>
                    ))}
                </Table>
            ) : (
                <Card>
                    <EmptyState
                        title="No payment history"
                        description="You don't have any verified payments yet."
                    />
                </Card>
            )}
        </MemberPage>
    );
}
