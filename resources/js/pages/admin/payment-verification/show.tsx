import { CheckCircle2, XCircle, FileText } from 'lucide-react';
import React, { useState } from 'react';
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
import { useParams, useRouter } from '@/components/snn/navigation';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import type { Contribution, Receipt } from '@/lib/types';
import {
    formatDate,
    formatCurrency,
    contributionStatusLabel,
    generateId,
} from '@/lib/utils';

export default function PaymentVerificationDetailPage() {
    const params = useParams();
    const router = useRouter();
    const { user } = useAuth();
    const { data, dispatch } = useStore();
    const toast = useToast();
    const contribution = data.contributions.find((c) => c.id === params.id);
    const [action, setAction] = useState<'approve' | 'reject' | null>(null);
    const [notes, setNotes] = useState('');
    const [confirmOpen, setConfirmOpen] = useState(false);

    if (!contribution) {
        return (
            <AdminPage title="Contribution not found">
                <Card>
                    <CardContent className="py-10 text-center">
                        <ButtonLink
                            href="/admin/payment-verification"
                            variant="outline"
                        >
                            Back
                        </ButtonLink>
                    </CardContent>
                </Card>
            </AdminPage>
        );
    }

    const member = data.members.find((m) => m.id === contribution.memberId);
    const campaign = data.campaigns.find(
        (c) => c.id === contribution.campaignId,
    );

    // Prevent duplicate verification
    const alreadyPaid = contribution.status === 'paid';

    const handleApprove = () => {
        const now = new Date().toISOString();
        const receiptId = generateId('r');
        const receiptNum = `SNN-CT-${String(data.receipts.length + 1).padStart(4, '0')}`;
        const updated: Contribution = {
            ...contribution,
            status: 'paid',
            verifiedAt: now,
            verifiedBy: user!.id,
            rejectionReason: null,
            receiptId,
        };
        dispatch({ type: 'UPDATE_CONTRIBUTION', contribution: updated });
        const receipt: Receipt = {
            id: receiptId,
            receiptNumber: receiptNum,
            memberId: contribution.memberId,
            type: 'campaign_contribution',
            referenceId: contribution.id,
            campaignId: contribution.campaignId,
            amount: contribution.requiredAmount,
            paymentMethod: 'Zelle',
            paymentReference: contribution.paymentReference ?? '',
            paymentDate: contribution.submittedAt ?? now,
            verificationDate: now,
            verifiedBy: user!.id,
            createdAt: now,
        };
        dispatch({ type: 'ADD_RECEIPT', receipt });
        dispatch({
            type: 'ADD_NOTIFICATION',
            notification: {
                id: generateId('n'),
                userId: member!.userId,
                type: 'payment_verification',
                title: 'Contribution Verified',
                message: `Your contribution to "${campaign?.title}" has been verified. Receipt ${receiptNum} is available.`,
                read: false,
                createdAt: now,
                link: `/member/receipts/${receiptId}`,
            },
        });
        dispatch({
            type: 'ADD_ADMIN_ACTIVITY',
            activity: {
                id: generateId('aa'),
                adminId: user!.id,
                adminName: user!.name,
                action: 'Verified contribution',
                target: `${member?.fullName} — ${campaign?.title}`,
                timestamp: now,
            },
        });
        toast.success(
            'Contribution verified',
            `Receipt ${receiptNum} generated and member notified.`,
        );
        setConfirmOpen(false);
        setAction(null);
        setNotes('');
        router.push('/admin/payment-verification');
    };

    const handleReject = () => {
        const now = new Date().toISOString();
        const updated: Contribution = {
            ...contribution,
            status: 'rejected',
            verifiedBy: user!.id,
            rejectionReason: notes || 'Payment could not be verified.',
        };
        dispatch({ type: 'UPDATE_CONTRIBUTION', contribution: updated });
        dispatch({
            type: 'ADD_NOTIFICATION',
            notification: {
                id: generateId('n'),
                userId: member!.userId,
                type: 'payment_rejection',
                title: 'Contribution Rejected',
                message: `Your contribution to "${campaign?.title}" was rejected. Reason: ${notes || 'Payment could not be verified.'}`,
                read: false,
                createdAt: now,
                link: `/member/campaigns/${campaign?.id}`,
            },
        });
        toast.info(
            'Contribution rejected',
            `${member?.fullName} has been notified.`,
        );
        setConfirmOpen(false);
        setAction(null);
        setNotes('');
        router.push('/admin/payment-verification');
    };

    return (
        <AdminPage
            title="Verify Contribution"
            description={contribution.id}
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                {
                    label: 'Payment Verification',
                    href: '/admin/payment-verification',
                },
                { label: 'Review' },
            ]}
        >
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Payment Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <div className="flex justify-between">
                                <span className="text-ink/60">Member</span>
                                <span className="font-medium">
                                    {member?.fullName}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-ink/60">Campaign</span>
                                <span className="font-medium">
                                    {campaign?.title}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-ink/60">
                                    Required Amount
                                </span>
                                <span className="font-medium">
                                    {formatCurrency(
                                        contribution.requiredAmount,
                                    )}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-ink/60">
                                    Payment Reference
                                </span>
                                <span className="font-mono text-xs">
                                    {contribution.paymentReference}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-ink/60">Submitted</span>
                                <span className="font-medium">
                                    {formatDate(contribution.submittedAt)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-ink/60">Status</span>
                                <StatusBadge
                                    status={contribution.status}
                                    labelMap={contributionStatusLabel}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Payment Proof (Simulated)</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="rounded-md bg-sage/40 p-6 text-center">
                                <FileText className="mx-auto mb-2 h-10 w-10 text-brand/40" />
                                <p className="text-sm font-medium text-brand">
                                    Payment proof uploaded
                                </p>
                                <p className="mt-1 text-xs text-ink/60">
                                    Reference: {contribution.paymentReference}
                                </p>
                                <p className="mt-2 text-[10px] text-ink/40">
                                    In this prototype, no actual file is stored.
                                    Real verification would display the uploaded
                                    screenshot or PDF here.
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-4">
                    {!alreadyPaid ? (
                        <Card className="border-l-4 border-l-gold">
                            <CardHeader>
                                <CardTitle>Verification</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="flex flex-col gap-2">
                                    <Button
                                        onClick={() => setAction('approve')}
                                        leftIcon={
                                            <CheckCircle2 className="h-4 w-4" />
                                        }
                                    >
                                        Approve & Generate Receipt
                                    </Button>
                                    <Button
                                        onClick={() => setAction('reject')}
                                        variant="danger"
                                        leftIcon={
                                            <XCircle className="h-4 w-4" />
                                        }
                                    >
                                        Reject
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card className="border-l-4 border-l-success">
                            <CardContent>
                                <div className="flex items-center gap-2">
                                    <CheckCircle2 className="h-5 w-5 text-success" />
                                    <div>
                                        <p className="text-sm font-semibold text-success">
                                            Already Verified
                                        </p>
                                        <p className="mt-1 text-xs text-ink/60">
                                            This contribution was verified on{' '}
                                            {formatDate(
                                                contribution.verifiedAt,
                                            )}
                                            .
                                        </p>
                                        {contribution.receiptId && (
                                            <ButtonLink
                                                href={`/admin/receipts/${contribution.receiptId}`}
                                                size="sm"
                                                variant="outline"
                                                className="mt-2"
                                            >
                                                View Receipt
                                            </ButtonLink>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {action && (
                        <Card>
                            <CardHeader>
                                <CardTitle>
                                    {action === 'approve'
                                        ? 'Confirm Approval'
                                        : 'Confirm Rejection'}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {action === 'approve' && (
                                    <div className="rounded-md border border-success/20 bg-success-soft p-3 text-xs text-success">
                                        Approving will mark the contribution as
                                        paid and generate a receipt for the
                                        member.
                                    </div>
                                )}
                                <Textarea
                                    label={
                                        action === 'reject'
                                            ? 'Rejection reason'
                                            : 'Admin notes (optional)'
                                    }
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    rows={3}
                                />
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                            setAction(null);
                                            setNotes('');
                                        }}
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant={
                                            action === 'reject'
                                                ? 'danger'
                                                : 'primary'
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
                onConfirm={action === 'approve' ? handleApprove : handleReject}
                title={
                    action === 'approve'
                        ? 'Approve this contribution?'
                        : 'Reject this contribution?'
                }
                description={
                    action === 'approve'
                        ? `${member?.fullName}'s contribution will be marked as paid and a receipt will be generated.`
                        : `${member?.fullName}'s contribution will be rejected and they will be notified with the reason.`
                }
                confirmLabel={action === 'approve' ? 'Approve' : 'Reject'}
                danger={action === 'reject'}
            />
        </AdminPage>
    );
}
