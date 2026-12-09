import { Copy, Check, Upload, Info } from 'lucide-react';
import React, { useState } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { FileUpload } from '@/components/snn/file-upload';
import { Input } from '@/components/snn/input';
import { MemberPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import type { JoiningFee } from '@/lib/types';
import { formatDate, joiningFeeStatusLabel, formatCurrency } from '@/lib/utils';

export default function JoiningFeePage() {
    const { user } = useAuth();
    const { data, dispatch } = useStore();
    const toast = useToast();
    const member = user?.memberId
        ? data.members.find((m) => m.id === user.memberId)
        : null;
    const joiningFee = member
        ? data.joiningFees.find((j) => j.id === member.joiningFeeId)
        : null;
    const [reference, setReference] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [copied, setCopied] = useState<string | null>(null);

    if (!member || !joiningFee) {
        return null;
    }

    const copyToClipboard = (text: string, field: string) => {
        navigator.clipboard?.writeText(text);
        setCopied(field);
        setTimeout(() => setCopied(null), 1500);
        toast.success('Copied to clipboard');
    };

    const handleSubmit = () => {
        if (!reference.trim()) {
            toast.error('Please enter a payment reference');

            return;
        }

        setSubmitting(true);
        setTimeout(() => {
            const updated: JoiningFee = {
                ...joiningFee,
                status: 'submitted_for_verification',
                paymentReference: reference,
                submittedAt: new Date().toISOString(),
            };
            dispatch({ type: 'UPDATE_JOINING_FEE', joiningFee: updated });
            dispatch({
                type: 'ADD_NOTIFICATION',
                notification: {
                    id: `n-${Date.now()}`,
                    userId: user!.id,
                    type: 'joining_fee_verification',
                    title: 'Joining Fee Submitted',
                    message:
                        'Your joining fee payment is now pending administrative verification.',
                    read: false,
                    createdAt: new Date().toISOString(),
                    link: '/member/joining-fee',
                },
            });
            // Notify admins
            data.users
                .filter((u) => u.role === 'admin')
                .forEach((admin) => {
                    dispatch({
                        type: 'ADD_NOTIFICATION',
                        notification: {
                            id: `n-${Date.now()}-${admin.id}`,
                            userId: admin.id,
                            type: 'joining_fee_verification',
                            title: 'Joining Fee Submitted',
                            message: `${member.fullName} has submitted a joining fee payment for verification.`,
                            read: false,
                            createdAt: new Date().toISOString(),
                            link: '/admin/joining-fees',
                        },
                    });
                });
            setSubmitting(false);
            toast.success(
                'Payment submitted',
                'Your joining fee payment is now pending verification.',
            );
            setReference('');
        }, 600);
    };

    const isPaid =
        joiningFee.status === 'verified' || joiningFee.status === 'exempt';
    const isPending = joiningFee.status === 'submitted_for_verification';

    return (
        <MemberPage
            title="Joining Fee"
            description="Pay your $20 one-time joining fee via Zelle"
        >
            <div className="grid gap-6 lg:grid-cols-3">
                {/* Status card */}
                <Card>
                    <CardHeader>
                        <CardTitle>Payment Status</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-ink/60">Amount</span>
                            <span className="font-bold text-brand">
                                {formatCurrency(joiningFee.amount)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Status</span>
                            <StatusBadge
                                status={joiningFee.status}
                                labelMap={joiningFeeStatusLabel}
                            />
                        </div>
                        {joiningFee.paymentReference && (
                            <div className="flex justify-between">
                                <span className="text-ink/60">Reference</span>
                                <span className="text-xs font-medium">
                                    {joiningFee.paymentReference}
                                </span>
                            </div>
                        )}
                        {joiningFee.submittedAt && (
                            <div className="flex justify-between">
                                <span className="text-ink/60">Submitted</span>
                                <span className="font-medium">
                                    {formatDate(joiningFee.submittedAt)}
                                </span>
                            </div>
                        )}
                        {joiningFee.verifiedAt && (
                            <div className="flex justify-between">
                                <span className="text-ink/60">Verified</span>
                                <span className="font-medium">
                                    {formatDate(joiningFee.verifiedAt)}
                                </span>
                            </div>
                        )}
                        {joiningFee.rejectionReason && (
                            <div className="border-t border-sage/70 pt-2">
                                <p className="text-xs text-error">
                                    {joiningFee.rejectionReason}
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Zelle instructions */}
                {!isPaid && (
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Zelle Payment Instructions</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-start gap-2 rounded-md border border-warning/20 bg-warning-soft p-3">
                                <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-warning" />
                                <p className="text-xs text-warning">
                                    Payment occurs outside this website. SNN
                                    does not process payments online. Use Zelle
                                    through your bank to send the contribution,
                                    then submit the payment reference below for
                                    verification.
                                </p>
                            </div>
                            <div className="space-y-2">
                                {[
                                    {
                                        label: 'Recipient Name',
                                        value: data.settings.zelleRecipientName,
                                    },
                                    {
                                        label: 'Zelle Email',
                                        value: data.settings.zelleEmail,
                                    },
                                    {
                                        label: 'Amount',
                                        value: `$${joiningFee.amount}.00 USD`,
                                    },
                                    {
                                        label: 'Reference / Note',
                                        value: `Joining Fee - ${member.fullName}`,
                                    },
                                ].map((row) => (
                                    <div
                                        key={row.label}
                                        className="flex items-center justify-between rounded-md bg-sage/40 p-3"
                                    >
                                        <div>
                                            <p className="text-xs text-ink/60">
                                                {row.label}
                                            </p>
                                            <p className="text-sm font-medium text-ink">
                                                {row.value}
                                            </p>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                copyToClipboard(
                                                    row.value,
                                                    row.label,
                                                )
                                            }
                                            aria-label="Copy"
                                        >
                                            {copied === row.label ? (
                                                <Check className="h-4 w-4 text-success" />
                                            ) : (
                                                <Copy className="h-4 w-4" />
                                            )}
                                        </Button>
                                    </div>
                                ))}
                            </div>

                            {!isPending ? (
                                <div className="space-y-3 border-t border-sage/70 pt-4">
                                    <h4 className="text-sm font-semibold text-brand">
                                        Submit Payment Confirmation
                                    </h4>
                                    <p className="text-xs text-ink/60">
                                        After sending your payment via Zelle,
                                        enter the payment reference (or
                                        confirmation number) below.
                                    </p>
                                    <Input
                                        label="Payment Reference"
                                        value={reference}
                                        onChange={(e) =>
                                            setReference(e.target.value)
                                        }
                                        placeholder="e.g. Zelle confirmation number"
                                    />
                                    <FileUpload
                                        label="Upload Payment Proof (optional)"
                                        accept="image/*,.pdf"
                                        hint="Screenshot or PDF of your Zelle confirmation"
                                    />
                                    <Button
                                        onClick={handleSubmit}
                                        disabled={submitting}
                                        className="w-full"
                                        leftIcon={
                                            <Upload className="h-4 w-4" />
                                        }
                                    >
                                        {submitting
                                            ? 'Submitting...'
                                            : 'Submit for Verification'}
                                    </Button>
                                </div>
                            ) : (
                                <div className="border-t border-sage/70 pt-4">
                                    <div className="flex items-start gap-2 rounded-md border border-info/20 bg-info-soft p-3">
                                        <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-info" />
                                        <p className="text-xs text-info">
                                            Your payment is pending
                                            administrative verification. You
                                            will receive a notification once
                                            verified.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}

                {isPaid && (
                    <Card className="border-l-4 border-l-success lg:col-span-2">
                        <CardContent>
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success-soft text-success">
                                    <Check className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-brand">
                                        Joining Fee Verified
                                    </h3>
                                    <p className="text-sm text-ink/60">
                                        Your $20 joining fee has been verified.
                                        A receipt is available in your Receipts
                                        page.
                                    </p>
                                </div>
                            </div>
                            {joiningFee.receiptId && (
                                <a
                                    href={`/member/receipts/${joiningFee.receiptId}`}
                                    className="mt-4 inline-block"
                                >
                                    <Button variant="outline" size="sm">
                                        View Receipt
                                    </Button>
                                </a>
                            )}
                        </CardContent>
                    </Card>
                )}
            </div>
        </MemberPage>
    );
}
