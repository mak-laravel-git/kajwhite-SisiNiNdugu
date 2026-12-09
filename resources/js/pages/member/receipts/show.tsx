import { ArrowLeft, Printer, Download } from 'lucide-react';
import React from 'react';
import { Button, ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import Image from '@/components/snn/image';
import { useParams } from '@/components/snn/navigation';
import { MemberPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import { formatDate, formatCurrency, LOGO_SRC } from '@/lib/utils';

export default function ReceiptDetailPage() {
    const params = useParams();
    const { user } = useAuth();
    const { data } = useStore();
    const toast = useToast();
    const member = user?.memberId
        ? data.members.find((m) => m.id === user.memberId)
        : null;
    const receipt = data.receipts.find((r) => r.id === params.id);

    if (!member || !receipt) {
        return (
            <MemberPage title="Receipt not found">
                <Card>
                    <CardContent className="py-10 text-center">
                        <p className="text-ink/60">
                            This receipt does not exist.
                        </p>
                        <ButtonLink
                            href="/member/receipts"
                            variant="outline"
                            className="mt-4"
                        >
                            Back to Receipts
                        </ButtonLink>
                    </CardContent>
                </Card>
            </MemberPage>
        );
    }

    if (receipt.memberId !== member.id) {
        return (
            <MemberPage title="Access denied">
                <Card>
                    <CardContent className="py-10 text-center">
                        <p className="text-ink/60">
                            You can only view your own receipts.
                        </p>
                        <ButtonLink
                            href="/member/receipts"
                            variant="outline"
                            className="mt-4"
                        >
                            Back to Receipts
                        </ButtonLink>
                    </CardContent>
                </Card>
            </MemberPage>
        );
    }

    const campaign = receipt.campaignId
        ? data.campaigns.find((c) => c.id === receipt.campaignId)
        : null;
    const verifier = data.users.find((u) => u.id === receipt.verifiedBy);

    return (
        <MemberPage
            title="Receipt"
            description={receipt.receiptNumber}
            breadcrumbs={[
                { label: 'Dashboard', href: '/member/dashboard' },
                { label: 'Receipts', href: '/member/receipts' },
                { label: receipt.receiptNumber },
            ]}
            actions={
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
            }
        >
            <div className="mx-auto max-w-2xl print:max-w-none">
                <Card className="print:border-0 print:shadow-none">
                    <CardContent className="p-8">
                        {/* Demo notice */}
                        <div className="mb-6 rounded-md border border-gold/30 bg-gold/10 p-2 text-center print:bg-gold/10">
                            <p className="text-[10px] font-semibold tracking-wider text-gold-dark uppercase">
                                Demo Document — Not a Valid Financial Record
                            </p>
                        </div>

                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-sage pb-6">
                            <div className="flex items-center gap-3">
                                <Image
                                    src={LOGO_SRC}
                                    alt="Sisi Ni Ndugu"
                                    width={96}
                                    height={64}
                                    className="h-16 w-auto"
                                />
                                <div>
                                    <p className="text-lg font-bold text-brand">
                                        Sisi Ni Ndugu
                                    </p>
                                    <p className="text-[10px] tracking-wider text-gold-dark">
                                        UMOJA WETU NDIO UDUGU WETU
                                    </p>
                                    <p className="mt-0.5 text-[10px] text-ink/50">
                                        ssnindugu@gmail.com · +1 301-281-7158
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

                        {/* Payment details */}
                        <div className="space-y-4 py-6">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <p className="text-xs tracking-wider text-ink/50 uppercase">
                                        Received From
                                    </p>
                                    <p className="mt-1 font-semibold text-ink">
                                        {member.fullName}
                                    </p>
                                    <p className="text-xs text-ink/60">
                                        Member #{member.membershipNumber ?? '—'}
                                    </p>
                                    <p className="text-xs text-ink/60">
                                        {member.email}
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
                                        Reference: {receipt.paymentReference}
                                    </p>
                                </div>
                            </div>

                            <div className="rounded-md bg-sage/40 p-4">
                                <p className="mb-1 text-xs tracking-wider text-ink/50 uppercase">
                                    Description
                                </p>
                                <p className="text-sm font-medium text-ink">
                                    {receipt.type === 'joining_fee'
                                        ? 'Membership Joining Fee'
                                        : `Campaign Contribution — ${campaign?.title ?? 'Bereavement Campaign'}`}
                                </p>
                                {campaign && (
                                    <p className="mt-1 text-xs text-ink/60">
                                        In memory of {campaign.deceasedName}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-4 border-t border-sage pt-4">
                                <div>
                                    <p className="text-xs text-ink/50">
                                        Amount
                                    </p>
                                    <p className="text-2xl font-bold text-brand">
                                        {formatCurrency(receipt.amount)}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-ink/50">
                                        Payment Date
                                    </p>
                                    <p className="text-sm font-medium text-ink">
                                        {formatDate(receipt.paymentDate)}
                                    </p>
                                    <p className="mt-2 text-xs text-ink/50">
                                        Verification Date
                                    </p>
                                    <p className="text-sm font-medium text-ink">
                                        {formatDate(receipt.verificationDate)}
                                    </p>
                                    <p className="mt-2 text-xs text-ink/50">
                                        Verified By
                                    </p>
                                    <p className="text-sm font-medium text-ink">
                                        {verifier?.name ?? '—'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="border-t border-sage pt-6 text-center">
                            <p className="text-xs text-ink/50">
                                Thank you for your contribution to the Sisi Ni
                                Ndugu community.
                            </p>
                            <p className="mt-1 text-[10px] text-ink/40">
                                This receipt is generated from a prototype
                                system and is not a valid financial document.
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <div className="mt-6 flex justify-center gap-3 print:hidden">
                    <ButtonLink
                        href="/member/receipts"
                        variant="outline"
                        leftIcon={<ArrowLeft className="h-4 w-4" />}
                    >
                        Back to Receipts
                    </ButtonLink>
                    <Button
                        onClick={() => window.print()}
                        leftIcon={<Download className="h-4 w-4" />}
                    >
                        Download / Print
                    </Button>
                </div>
            </div>
        </MemberPage>
    );
}
