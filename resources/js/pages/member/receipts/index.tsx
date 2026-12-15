import { usePage } from '@inertiajs/react';
import { FileText } from 'lucide-react';
import { Card } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import Link from '@/components/snn/link';
import { MemberPage } from '@/components/snn/page';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { formatCurrency, formatDate } from '@/lib/utils';

type ReceiptItem = {
    id: string;
    receiptNumber: string;
    label: string;
    type: string;
    amountCents: number;
    zelleReference: string | null;
    paidAt: string | null;
    verifiedAt: string | null;
};

type Props = {
    receipts: ReceiptItem[];
};

export default function ReceiptsPage() {
    const { receipts } = usePage<Props>().props;

    return (
        <MemberPage
            title="Receipts"
            description="Your verified payment receipts"
        >
            {receipts.length > 0 ? (
                <Table
                    headers={[
                        'Receipt #',
                        'Type',
                        'Amount',
                        'Payment Date',
                        'Verification Date',
                        'Reference',
                        'Action',
                    ]}
                >
                    {receipts.map((r) => (
                        <TableRow key={r.id}>
                            <TableCell className="font-mono text-xs font-medium text-brand">
                                {r.receiptNumber}
                            </TableCell>
                            <TableCell className="text-xs text-ink/60">
                                {r.label}
                            </TableCell>
                            <TableCell className="font-medium">
                                {formatCurrency(r.amountCents / 100)}
                            </TableCell>
                            <TableCell className="text-xs text-ink/60">
                                {formatDate(r.paidAt)}
                            </TableCell>
                            <TableCell className="text-xs text-ink/60">
                                {formatDate(r.verifiedAt)}
                            </TableCell>
                            <TableCell className="text-xs text-ink/60">
                                {r.zelleReference ?? '—'}
                            </TableCell>
                            <TableCell>
                                <Link
                                    href={`/member/receipts/${r.id}`}
                                    className="inline-flex items-center gap-1 text-lg text-brand hover:underline"
                                >
                                    <FileText className="h-3 w-3" /> View
                                </Link>
                            </TableCell>
                        </TableRow>
                    ))}
                </Table>
            ) : (
                <Card>
                    <EmptyState
                        icon={<FileText className="h-6 w-6" />}
                        title="No receipts yet"
                        description="Receipts become available after your payments are verified by administrators."
                    />
                </Card>
            )}
        </MemberPage>
    );
}
