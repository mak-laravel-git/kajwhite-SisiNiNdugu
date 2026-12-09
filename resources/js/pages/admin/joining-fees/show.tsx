import { CheckCircle2, XCircle } from 'lucide-react';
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
import type { JoiningFee, Receipt } from '@/lib/types';
import { formatDate, formatCurrency, generateId } from '@/lib/utils';

const JF_LABELS: Record<string, string> = {
    unpaid: 'Unpaid',
    submitted_for_verification: 'Pending',
    verified: 'Verified',
    rejected: 'Rejected',
    exempt: 'Exempt',
};

export default function JoiningFeeDetailPage() {
    const params = useParams();
    const router = useRouter();
    const { user } = useAuth();
    const { data, dispatch } = useStore();
    const toast = useToast();
    const jf = data.joiningFees.find((j) => j.id === params.id);
    const [action, setAction] = useState<'approve' | 'reject' | null>(null);
    const [notes, setNotes] = useState('');
    const [confirmOpen, setConfirmOpen] = useState(false);

    if (!jf) {
        return (
            <AdminPage title="Joining fee not found">
                <Card>
                    <CardContent className="py-10 text-center">
                        <ButtonLink
                            href="/admin/joining-fees"
                            variant="outline"
                        >
                            Back
                        </ButtonLink>
                    </CardContent>
                </Card>
            </AdminPage>
        );
    }

    const member = data.members.find((m) => m.id === jf.memberId);

    const handleApprove = () => {
        const now = new Date().toISOString();
        const receiptId = generateId('r');
        const receiptNum = `SNN-JF-${String(data.receipts.length + 1).padStart(4, '0')}`;
        const updated: JoiningFee = {
            ...jf,
            status: 'verified',
            verifiedAt: now,
            verifiedBy: user!.id,
            rejectionReason: null,
            receiptId,
        };
        dispatch({ type: 'UPDATE_JOINING_FEE', joiningFee: updated });
        const receipt: Receipt = {
            id: receiptId,
            receiptNumber: receiptNum,
            memberId: jf.memberId,
            type: 'joining_fee',
            referenceId: jf.id,
            amount: jf.amount,
            paymentMethod: 'Zelle',
            paymentReference: jf.paymentReference ?? '',
            paymentDate: jf.submittedAt ?? now,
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
                type: 'joining_fee_verification',
                title: 'Joining Fee Verified',
                message: `Your $${jf.amount} joining fee has been verified. Receipt ${receiptNum} is available.`,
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
                action: 'Verified joining fee',
                target: member?.fullName ?? '',
                timestamp: now,
            },
        });
        toast.success(
            'Joining fee verified',
            `Receipt ${receiptNum} generated.`,
        );
        setConfirmOpen(false);
        setAction(null);
        router.push('/admin/joining-fees');
    };

    const handleReject = () => {
        const now = new Date().toISOString();
        const updated: JoiningFee = {
            ...jf,
            status: 'rejected',
            verifiedBy: user!.id,
            rejectionReason: notes || 'Payment could not be verified.',
        };
        dispatch({ type: 'UPDATE_JOINING_FEE', joiningFee: updated });
        dispatch({
            type: 'ADD_NOTIFICATION',
            notification: {
                id: generateId('n'),
                userId: member!.userId,
                type: 'payment_rejection',
                title: 'Joining Fee Rejected',
                message: `Your joining fee payment was rejected. Reason: ${notes || 'Payment could not be verified.'}`,
                read: false,
                createdAt: now,
                link: '/member/joining-fee',
            },
        });
        toast.info(
            'Joining fee rejected',
            `${member?.fullName} has been notified.`,
        );
        setConfirmOpen(false);
        setAction(null);
        router.push('/admin/joining-fees');
    };

    return (
        <AdminPage
            title="Joining Fee Review"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Joining Fees', href: '/admin/joining-fees' },
                { label: 'Review' },
            ]}
        >
            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2">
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
                            <span className="text-ink/60">Amount</span>
                            <span className="font-medium">
                                {formatCurrency(jf.amount)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Reference</span>
                            <span className="font-mono text-xs">
                                {jf.paymentReference ?? '—'}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Submitted</span>
                            <span className="font-medium">
                                {formatDate(jf.submittedAt)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Status</span>
                            <StatusBadge
                                status={jf.status}
                                labelMap={JF_LABELS}
                            />
                        </div>
                        {jf.verifiedAt && (
                            <div className="flex justify-between">
                                <span className="text-ink/60">Verified</span>
                                <span className="font-medium">
                                    {formatDate(jf.verifiedAt)}
                                </span>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <div className="space-y-4">
                    {jf.status === 'submitted_for_verification' ? (
                        <Card className="border-l-4 border-l-gold">
                            <CardHeader>
                                <CardTitle>Verification</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <Button
                                    className="w-full"
                                    onClick={() => setAction('approve')}
                                    leftIcon={
                                        <CheckCircle2 className="h-4 w-4" />
                                    }
                                >
                                    Approve & Generate Receipt
                                </Button>
                                <Button
                                    className="w-full"
                                    variant="danger"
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
                                    Already processed
                                </p>
                            </CardContent>
                        </Card>
                    )}

                    {action && (
                        <Card>
                            <CardContent className="space-y-3">
                                <Textarea
                                    label={
                                        action === 'reject'
                                            ? 'Rejection reason'
                                            : 'Notes'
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
                        ? 'Approve this joining fee?'
                        : 'Reject this joining fee?'
                }
                description={
                    action === 'approve'
                        ? 'A receipt will be generated and the member will be notified.'
                        : 'The member will be notified with the rejection reason.'
                }
                confirmLabel={action === 'approve' ? 'Approve' : 'Reject'}
                danger={action === 'reject'}
            />
        </AdminPage>
    );
}
