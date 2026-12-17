import { router, usePage } from '@inertiajs/react';
import { CheckCircle2, XCircle } from 'lucide-react';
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
import { MemberPage } from '@/components/snn/page';
import {
    contributionStatusLabel,
    formatCurrency,
    formatDate,
} from '@/lib/utils';
import { proof, reject, verify } from '@/routes/member/claims/payments';

type Props = {
    payment: {
        id: string;
        claimId: string;
        campaignTitle: string;
        memberName: string;
        amountCents: number;
        status: string;
        rejectionReason: string | null;
        submission: {
            id: string;
            paidAt: string | null;
            reference: string | null;
            originalName: string | null;
            hasProof: boolean;
            submittedAt: string | null;
        } | null;
        reviews: Review[];
    };
};

export default function FamilyPaymentPage() {
    const { payment } = usePage<Props>().props;
    const [action, setAction] = useState<'verify' | 'reject' | null>(null);
    const [reason, setReason] = useState('');

    const route = {
        claim: Number(payment.claimId),
        obligation: Number(payment.id),
    };
    const { submission } = payment;
    const isPending = payment.status === 'submitted' && submission !== null;

    const confirm = () => {
        if (!action || !submission) {
            return;
        }

        router.post(
            (action === 'verify' ? verify : reject).url(route),
            { submissionId: submission.id, reason },
            { preserveScroll: true, onFinish: () => setAction(null) },
        );
    };

    return (
        <MemberPage
            title="Payment to your family"
            description={payment.campaignTitle}
            actions={
                <ButtonLink
                    href={`/member/claims/${payment.claimId}`}
                    variant="outline"
                    size="sm"
                >
                    Back to claim
                </ButtonLink>
            }
        >
            <div className="mx-auto max-w-2xl space-y-6">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>{payment.memberName}</CardTitle>
                        <StatusBadge
                            status={payment.status}
                            labelMap={contributionStatusLabel}
                        />
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-ink/60">Amount</span>
                            <span className="font-medium">
                                {formatCurrency(payment.amountCents / 100)}
                            </span>
                        </div>
                        {submission && (
                            <>
                                <div className="flex justify-between">
                                    <span className="text-ink/60">
                                        Reference
                                    </span>
                                    <span className="font-medium break-all">
                                        {submission.reference ?? '—'}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-ink/60">Paid on</span>
                                    <span>{formatDate(submission.paidAt)}</span>
                                </div>
                                {submission.hasProof && (
                                    <div className="flex justify-between gap-3">
                                        <span className="text-ink/60">
                                            Proof
                                        </span>
                                        <a
                                            href={proof.url({
                                                ...route,
                                                submission: Number(
                                                    submission.id,
                                                ),
                                            })}
                                            className="break-all text-brand underline"
                                        >
                                            {submission.originalName ??
                                                'Download'}
                                        </a>
                                    </div>
                                )}
                            </>
                        )}
                        <ReviewHistory reviews={payment.reviews} />
                    </CardContent>
                </Card>

                {isPending && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Did this money arrive?</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <p className="text-sm text-ink/70">
                                Check the family&apos;s bank or Zelle account
                                before you verify. Verifying issues a receipt
                                and cannot be undone.
                            </p>
                            <Textarea
                                label="Reason (needed to reject)"
                                rows={2}
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                            />
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    onClick={() => setAction('verify')}
                                    leftIcon={
                                        <CheckCircle2 className="h-4 w-4" />
                                    }
                                >
                                    Verify payment
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => setAction('reject')}
                                    disabled={reason.trim() === ''}
                                    leftIcon={<XCircle className="h-4 w-4" />}
                                >
                                    Reject
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>

            <ConfirmDialog
                open={action !== null}
                onClose={() => setAction(null)}
                onConfirm={confirm}
                title={
                    action === 'verify'
                        ? 'Verify this payment?'
                        : 'Reject this payment?'
                }
                description={
                    action === 'verify'
                        ? `This confirms the money from ${payment.memberName} arrived.`
                        : 'The member will be asked to submit it again.'
                }
                confirmLabel={action === 'verify' ? 'Verify' : 'Reject'}
                danger={action === 'reject'}
            />
        </MemberPage>
    );
}
