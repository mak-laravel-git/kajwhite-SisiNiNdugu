import { usePage } from '@inertiajs/react';
import { CheckCircle2, TrendingUp, Wallet } from 'lucide-react';
import { useMemo } from 'react';
import { Card } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import Link from '@/components/snn/link';
import { MemberPage } from '@/components/snn/page';
import { StatCard } from '@/components/snn/stat-card';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { formatCurrency, formatDate } from '@/lib/utils';

type ContributionItem = {
    id: string;
    campaignId: string;
    campaignTitle: string;
    amountCents: number;
    status: string;
    paymentReference: string | null;
    submittedAt: string | null;
    verifiedAt: string | null;
    receiptId: string | null;
};

type Props = {
    contributions: ContributionItem[];
};

export default function PaymentHistoryPage() {
    const { contributions } = usePage<Props>().props;

    const history = useMemo(
        () =>
            [...contributions].sort((a, b) =>
                (b.verifiedAt ?? b.submittedAt ?? '').localeCompare(
                    a.verifiedAt ?? a.submittedAt ?? '',
                ),
            ),
        [contributions],
    );

    const paid = history.filter((h) => h.status === 'paid');
    const totalPaid = paid.reduce((sum, h) => sum + h.amountCents, 0);

    return (
        <MemberPage
            title="Payment History"
            description="Submitted, verified, and rejected contribution activity"
        >
            <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
                <StatCard
                    label="Total Paid"
                    value={formatCurrency(totalPaid / 100)}
                    icon={Wallet}
                    accent="success"
                />
                <StatCard
                    label="Verified Payments"
                    value={paid.length.toString()}
                    icon={CheckCircle2}
                    accent="brand"
                />
                <StatCard
                    label="Average Payment"
                    value={
                        paid.length > 0
                            ? formatCurrency(totalPaid / paid.length / 100)
                            : '$0'
                    }
                    icon={TrendingUp}
                    accent="info"
                />
            </div>

            {history.length > 0 ? (
                <Table
                    headers={[
                        'Campaign',
                        'Status',
                        'Amount',
                        'Submitted',
                        'Verified',
                        'Reference',
                        'Receipt',
                    ]}
                >
                    {history.map((h) => (
                        <TableRow key={h.id}>
                            <TableCell className="text-sm">
                                <Link
                                    href={`/member/contributions/${h.id}`}
                                    className="text-brand hover:underline"
                                >
                                    {h.campaignTitle}
                                </Link>
                            </TableCell>
                            <TableCell className="text-xs capitalize text-ink/60">
                                {h.status}
                            </TableCell>
                            <TableCell className="font-medium">
                                {formatCurrency(h.amountCents / 100)}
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
                        description="You don't have any contribution payment activity yet."
                    />
                </Card>
            )}
        </MemberPage>
    );
}
