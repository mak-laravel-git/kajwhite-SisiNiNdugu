import { usePage } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button, ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import Image from '@/components/snn/image';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useOrganization } from '@/hooks/use-organization';
import { formatCurrency, formatDate } from '@/lib/utils';

type ReceiptProp = {
    id: string;
    receiptNumber: string;
    label: string;
    type: string;
    amountCents: number;
    zelleReference: string | null;
    paidAt: string | null;
    verifiedAt: string | null;
    createdAt: string | null;
    memberName: string;
    memberEmail: string | null;
    membershipNumber: number | null;
    campaignTitle: string | null;
    deceasedName: string | null;
    verifiedByName: string | null;
};

type Props = {
    receipt: ReceiptProp;
};

export default function AdminReceiptDetailPage() {
    const organization = useOrganization();
    const { receipt } = usePage<Props>().props;
    const toast = useToast();

    return (
        <AdminPage
            title="Receipt"
            description={receipt.receiptNumber}
            hideHeaderOnPrint
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Receipts', href: '/admin/receipts' },
                { label: receipt.receiptNumber },
            ]}
            actions={
                <div className="flex gap-2">
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                            window.print();
                            toast.info('Opening print dialog...');
                        }}
                        leftIcon={<Printer className="h-4 w-4" />}
                    >
                        Print
                    </Button>
                    <ButtonLink
                        href="/admin/receipts"
                        variant="outline"
                        size="sm"
                        leftIcon={<ArrowLeft className="h-4 w-4" />}
                    >
                        Back
                    </ButtonLink>
                </div>
            }
        >
            <div className="print-area print:max-w-none">
                <Card className="print:border-0 print:shadow-none">
                    <CardContent className="p-8">
                        <div className="flex items-center justify-between border-b border-sage pb-6">
                            <div className="flex items-center gap-3">
                                <Image
                                    src={organization.logoUrl}
                                    alt={organization.name}
                                    width={96}
                                    height={64}
                                    className="box-content h-16 w-auto rounded-lg p-0.5 dark:bg-white"
                                />
                                <div>
                                    <p className="text-lg font-bold text-brand">
                                        Sisi Ni Ndugu
                                    </p>
                                    <p className="text-[10px] tracking-wider text-gold-dark">
                                        UMOJA WETU NDIO UDUGU WETU
                                    </p>
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-ink/50">
                                    Receipt Number
                                </p>
                                <p className="font-mono font-semibold text-brand">
                                    {receipt.receiptNumber}
                                </p>
                                <p className="mt-1 text-[10px] text-ink/50">
                                    Issued: {formatDate(receipt.createdAt)}
                                </p>
                            </div>
                        </div>

                        <div className="space-y-4 py-6">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <p className="text-xs tracking-wider text-ink/50 uppercase">
                                        Received From
                                    </p>
                                    <p className="mt-1 font-semibold text-ink">
                                        {receipt.memberName}
                                    </p>
                                    <p className="text-xs text-ink/60">
                                        Member #
                                        {receipt.membershipNumber ?? '—'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs tracking-wider text-ink/50 uppercase">
                                        Payment Method
                                    </p>
                                    <p className="mt-1 font-semibold text-ink">
                                        Zelle
                                    </p>
                                    <p className="text-xs text-ink/60">
                                        Reference:{' '}
                                        {receipt.zelleReference ?? '—'}
                                    </p>
                                </div>
                            </div>

                            <div className="rounded-md bg-sage/40 p-4">
                                <p className="mb-1 text-xs tracking-wider text-ink/50 uppercase">
                                    Description
                                </p>
                                <p className="text-sm font-medium text-ink">
                                    {receipt.type === 'joining_fee'
                                        ? receipt.label
                                        : `Campaign Contribution — ${receipt.campaignTitle ?? receipt.label}`}
                                </p>
                                {receipt.deceasedName && (
                                    <p className="mt-1 text-xs text-ink/60">
                                        In memory of {receipt.deceasedName}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-4 border-t border-sage pt-4">
                                <div>
                                    <p className="text-xs text-ink/50">
                                        Amount
                                    </p>
                                    <p className="text-2xl font-bold text-brand">
                                        {formatCurrency(
                                            receipt.amountCents / 100,
                                        )}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-ink/50">
                                        Payment Date
                                    </p>
                                    <p className="text-sm font-medium text-ink">
                                        {formatDate(receipt.paidAt)}
                                    </p>
                                    <p className="mt-2 text-xs text-ink/50">
                                        Verification Date
                                    </p>
                                    <p className="text-sm font-medium text-ink">
                                        {formatDate(receipt.verifiedAt)}
                                    </p>
                                    <p className="mt-2 text-xs text-ink/50">
                                        Verified By
                                    </p>
                                    <p className="text-sm font-medium text-ink">
                                        {receipt.verifiedByName ?? '—'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
