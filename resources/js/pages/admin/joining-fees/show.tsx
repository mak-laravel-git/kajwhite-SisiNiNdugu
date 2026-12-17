import { router, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Textarea } from '@/components/snn/input';
import { ConfirmDialog } from '@/components/snn/modal';
import { AdminPage } from '@/components/snn/page';
import { formatCurrency, formatDate, joiningFeeStatusLabel } from '@/lib/utils';

type JoiningFeeProp = {
    id: string;
    status: string;
    label: string;
    dueDate: string | null;
    isOverdue: boolean;
    amountCents: number;
    rejectionReason: string | null;
    verifiedAt: string | null;
    member: {
        id: string;
        fullName: string;
        membershipNumber: string | null;
    };
    submission: {
        id: string;
        paidAt: string | null;
        reference: string | null;
        originalName: string | null;
        submittedAt: string | null;
    } | null;
};

type Props = {
    joiningFee: JoiningFeeProp;
};

export default function JoiningFeeDetailPage() {
    const { joiningFee } = usePage<Props>().props;
    const [action, setAction] = useState<'verify' | 'reject' | null>(null);
    const [reason, setReason] = useState('');
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [processing, setProcessing] = useState(false);

    const baseUrl = `/admin/joining-fees/${joiningFee.id}`;
    const isPending = joiningFee.status === 'submitted';
    const canRecord = ['unpaid', 'rejected'].includes(joiningFee.status);
    const record = useForm<{
        paidAt: string;
        reference: string;
        proof: File | null;
    }>({ paidAt: '', reference: '', proof: null });

    const handleRecord = (event: React.FormEvent) => {
        event.preventDefault();
        record.post(`${baseUrl}/record-payment`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => record.reset(),
        });
    };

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
            title="Membership Fee Review"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Membership Fees', href: '/admin/joining-fees' },
                { label: joiningFee.member.fullName },
            ]}
            actions={
                <ButtonLink
                    href="/admin/joining-fees"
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
                            status={
                                joiningFee.isOverdue
                                    ? 'overdue'
                                    : joiningFee.status
                            }
                            labelMap={joiningFeeStatusLabel}
                        />
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-ink/60">Member</span>
                            <span className="font-medium">
                                {joiningFee.member.fullName}
                            </span>
                        </div>
                        {joiningFee.member.membershipNumber && (
                            <div className="flex justify-between">
                                <span className="text-ink/60">
                                    Membership #
                                </span>
                                <span className="font-medium">
                                    {joiningFee.member.membershipNumber}
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between">
                            <span className="text-ink/60">Fee</span>
                            <span className="font-medium">
                                {joiningFee.label}
                            </span>
                        </div>
                        {joiningFee.dueDate && (
                            <div className="flex justify-between">
                                <span className="text-ink/60">Due date</span>
                                <span className="font-medium">
                                    {formatDate(joiningFee.dueDate)}
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between">
                            <span className="text-ink/60">Amount</span>
                            <span className="font-medium">
                                {formatCurrency(joiningFee.amountCents / 100)}
                            </span>
                        </div>
                        {joiningFee.submission && (
                            <>
                                <div className="flex justify-between">
                                    <span className="text-ink/60">
                                        Reference
                                    </span>
                                    <span className="font-mono text-xs">
                                        {joiningFee.submission.reference ?? '—'}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-ink/60">Paid at</span>
                                    <span className="font-medium">
                                        {joiningFee.submission.paidAt
                                            ? formatDate(
                                                  joiningFee.submission.paidAt,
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
                                            joiningFee.submission.submittedAt,
                                        )}
                                    </span>
                                </div>
                                {joiningFee.submission.originalName && (
                                    <div className="pt-1">
                                        <ButtonLink
                                            href={`${baseUrl}/proof/${joiningFee.submission.id}`}
                                            variant="outline"
                                            size="sm"
                                            external
                                        >
                                            Download proof (
                                            {joiningFee.submission.originalName}
                                            )
                                        </ButtonLink>
                                    </div>
                                )}
                            </>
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
                            <p className="text-destructive">
                                {joiningFee.rejectionReason}
                            </p>
                        )}
                        <div className="pt-2">
                            <ButtonLink
                                href={`/admin/applications/${joiningFee.member.id}`}
                                variant="ghost"
                                size="sm"
                            >
                                View application
                            </ButtonLink>
                        </div>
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
                                    Verify fee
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
                                    {joiningFee.status === 'verified'
                                        ? 'Fee verified'
                                        : joiningFee.status === 'rejected'
                                          ? 'Fee rejected'
                                          : joiningFee.status === 'unpaid'
                                            ? 'Awaiting payment'
                                            : 'No action required'}
                                </p>
                            </CardContent>
                        </Card>
                    )}

                    {canRecord && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Record a payment</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <form
                                    onSubmit={handleRecord}
                                    className="space-y-3"
                                >
                                    <p className="text-sm text-ink/60">
                                        For a Zelle payment you have confirmed
                                        yourself. It is verified at once and a
                                        receipt is issued.
                                    </p>
                                    <Input
                                        label="Payment date"
                                        type="date"
                                        required
                                        value={record.data.paidAt}
                                        onChange={(e) =>
                                            record.setData(
                                                'paidAt',
                                                e.target.value,
                                            )
                                        }
                                        error={record.errors.paidAt}
                                    />
                                    <Input
                                        label="Zelle reference"
                                        required
                                        value={record.data.reference}
                                        onChange={(e) =>
                                            record.setData(
                                                'reference',
                                                e.target.value,
                                            )
                                        }
                                        error={record.errors.reference}
                                    />
                                    <Input
                                        label="Proof (optional)"
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg"
                                        onChange={(e) =>
                                            record.setData(
                                                'proof',
                                                e.target.files?.[0] ?? null,
                                            )
                                        }
                                        error={record.errors.proof}
                                    />
                                    <Button
                                        type="submit"
                                        className="w-full"
                                        disabled={record.processing}
                                    >
                                        Record payment
                                    </Button>
                                </form>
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
                        ? 'Verify this membership fee?'
                        : 'Reject this membership fee?'
                }
                description={
                    action === 'verify'
                        ? 'The fee will be marked verified and a receipt will be issued.'
                        : 'The member will be able to resubmit payment confirmation.'
                }
                confirmLabel={action === 'verify' ? 'Verify' : 'Reject'}
                danger={action === 'reject'}
            />
        </AdminPage>
    );
}
