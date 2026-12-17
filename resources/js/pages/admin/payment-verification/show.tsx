import { router, usePage } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import { useState } from 'react';
import { ReviewHistory } from '@/components/payments/review-history';
import type { Review } from '@/components/payments/review-history';
import { StatusBadge } from '@/components/snn/badge';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Textarea } from '@/components/snn/input';
import { ConfirmDialog } from '@/components/snn/modal';
import { AdminPage } from '@/components/snn/page';
import {
    contributionStatusLabel,
    formatCurrency,
    formatDate,
} from '@/lib/utils';

type ContributionProp = {
    id: string;
    status: string;
    amountCents: number;
    rejectionReason: string | null;
    verifiedAt: string | null;
    dueAt: string | null;
    paidLate: boolean;
    campaign: { id: string; title: string };
    member: {
        id: string;
        fullName: string;
        membershipNumber: number | null;
        email: string | null;
    };
    submission: {
        id: string;
        paidAt: string | null;
        reference: string | null;
        originalName: string | null;
        submittedAt: string | null;
    } | null;
    reviews: Review[];
    receiptId: string | null;
};

type Props = {
    contribution: ContributionProp;
};

export default function PaymentVerificationDetailPage() {
    const { contribution } = usePage<Props>().props;
    const [action, setAction] = useState<'verify' | 'reject' | null>(null);
    const [reason, setReason] = useState('');
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [processing, setProcessing] = useState(false);

    const baseUrl = `/admin/payment-verification/${contribution.id}`;
    const isPending = contribution.status === 'submitted';

    const submit = (path: string, payload: Record<string, string> = {}) => {
        router.post(`${baseUrl}/${path}`, payload, {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: () => {
                setConfirmOpen(false);
                setAction(null);
                setReason('');
            },
        });
    };

    const handleVerify = () => submit('verify');
    const handleReject = () => submit('reject', { reason });

    return (
        <AdminPage
            title="Payment Verification"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                {
                    label: 'Payment Verification',
                    href: '/admin/payment-verification',
                },
                { label: contribution.member.fullName },
            ]}
            actions={
                <ButtonLink
                    href="/admin/payment-verification"
                    variant="outline"
                    size="sm"
                    leftIcon={<ArrowLeft className="h-4 w-4" />}
                >
                    Back
                </ButtonLink>
            }
        >
            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Payment Details</CardTitle>
                        <StatusBadge
                            status={contribution.status}
                            labelMap={contributionStatusLabel}
                        />
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-ink/60">Member</span>
                            <span className="font-medium">
                                {contribution.member.fullName}
                            </span>
                        </div>
                        {contribution.member.membershipNumber && (
                            <div className="flex justify-between">
                                <span className="text-ink/60">
                                    Membership #
                                </span>
                                <span className="font-medium">
                                    {contribution.member.membershipNumber}
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between">
                            <span className="text-ink/60">Campaign</span>
                            <span className="font-medium">
                                {contribution.campaign.title}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Amount</span>
                            <span className="font-medium">
                                {formatCurrency(contribution.amountCents / 100)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Deadline</span>
                            <span className="font-medium">
                                {formatDate(contribution.dueAt)}
                            </span>
                        </div>
                        {contribution.paidLate && (
                            <p className="rounded-md bg-overdue-soft p-2 text-overdue">
                                Paid after the deadline. Verifying this payment
                                starts a new probation period.
                            </p>
                        )}
                        {contribution.submission && (
                            <>
                                <div className="flex justify-between">
                                    <span className="text-ink/60">
                                        Reference
                                    </span>
                                    <span className="font-mono text-xs">
                                        {contribution.submission.reference ??
                                            '—'}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-ink/60">Paid at</span>
                                    <span className="font-medium">
                                        {contribution.submission.paidAt
                                            ? formatDate(
                                                  contribution.submission
                                                      .paidAt,
                                              )
                                            : '—'}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-ink/60">
                                        Submitted
                                    </span>
                                    <span className="font-medium">
                                        {formatDate(
                                            contribution.submission.submittedAt,
                                        )}
                                    </span>
                                </div>
                                {contribution.submission.originalName && (
                                    <div className="pt-1">
                                        <ButtonLink
                                            href={`${baseUrl}/proof/${contribution.submission.id}`}
                                            variant="outline"
                                            size="sm"
                                            external
                                        >
                                            Download proof (
                                            {
                                                contribution.submission
                                                    .originalName
                                            }
                                            )
                                        </ButtonLink>
                                    </div>
                                )}
                            </>
                        )}
                        {contribution.verifiedAt && (
                            <div className="flex justify-between">
                                <span className="text-ink/60">Verified</span>
                                <span className="font-medium">
                                    {formatDate(contribution.verifiedAt)}
                                </span>
                            </div>
                        )}
                        {contribution.rejectionReason && (
                            <p className="text-destructive">
                                {contribution.rejectionReason}
                            </p>
                        )}
                        <ReviewHistory reviews={contribution.reviews} />
                        {contribution.receiptId && (
                            <div className="pt-2">
                                <ButtonLink
                                    href={`/admin/receipts/${contribution.receiptId}`}
                                    variant="ghost"
                                    size="sm"
                                >
                                    View receipt
                                </ButtonLink>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <div className="space-y-4">
                    {isPending ? (
                        <Card className="border-l-4 border-l-gold">
                            <CardHeader>
                                <CardTitle>Verification</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <Button
                                    className="w-full"
                                    disabled={processing}
                                    onClick={() => {
                                        setAction('verify');
                                        setConfirmOpen(true);
                                    }}
                                    leftIcon={
                                        <CheckCircle2 className="h-4 w-4" />
                                    }
                                >
                                    Verify payment
                                </Button>
                                <Button
                                    className="w-full"
                                    variant="danger"
                                    disabled={processing}
                                    onClick={() => setAction('reject')}
                                    leftIcon={<XCircle className="h-4 w-4" />}
                                >
                                    Reject
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card className="border-l-4 border-l-success">
                            <CardContent>
                                <p className="text-sm font-medium text-success">
                                    {contribution.status === 'paid'
                                        ? 'Payment verified'
                                        : contribution.status === 'rejected'
                                          ? 'Payment rejected'
                                          : 'No action required'}
                                </p>
                            </CardContent>
                        </Card>
                    )}

                    {action === 'reject' && (
                        <Card>
                            <CardContent className="space-y-3">
                                <Textarea
                                    label="Rejection reason"
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    rows={3}
                                />
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                            setAction(null);
                                            setReason('');
                                        }}
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="danger"
                                        disabled={
                                            processing || reason.trim() === ''
                                        }
                                        onClick={() => setConfirmOpen(true)}
                                    >
                                        Confirm
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>

            <ConfirmDialog
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={action === 'verify' ? handleVerify : handleReject}
                title={
                    action === 'verify'
                        ? 'Verify this contribution?'
                        : 'Reject this contribution?'
                }
                description={
                    action === 'verify'
                        ? 'The contribution will be marked paid and a receipt will be issued.'
                        : 'The member will be able to resubmit payment confirmation.'
                }
                confirmLabel={action === 'verify' ? 'Verify' : 'Reject'}
                danger={action === 'reject'}
            />
        </AdminPage>
    );
}
