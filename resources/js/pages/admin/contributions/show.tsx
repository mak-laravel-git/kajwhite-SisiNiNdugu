import { useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { recordPayment } from '@/actions/App/Http/Controllers/Admin/ContributionController';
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
import { Input, Textarea } from '@/components/snn/input';
import { Modal } from '@/components/snn/modal';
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
    note: string | null;
    reviews: Review[];
    receiptId: string | null;
    canRecordPayment: boolean;
};

type Props = {
    contribution: ContributionProp;
};

export default function ContributionDetailPage() {
    const { contribution } = usePage<Props>().props;
    const [recording, setRecording] = useState(false);
    const form = useForm<{
        paidAt: string;
        reference: string;
        note: string;
        proof: File | null;
    }>({ paidAt: '', reference: '', note: '', proof: null });

    const submit = () =>
        form.post(recordPayment.url(Number(contribution.id)), {
            forceFormData: true,
            onSuccess: () => {
                setRecording(false);
                form.reset();
            },
        });

    return (
        <AdminPage
            title="Contribution Details"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Contributions', href: '/admin/contributions' },
                { label: 'Details' },
            ]}
            actions={
                <div className="flex gap-2">
                    {contribution.canRecordPayment && (
                        <Button size="sm" onClick={() => setRecording(true)}>
                            Record payment
                        </Button>
                    )}
                    {contribution.status === 'submitted' && (
                        <ButtonLink
                            href={`/admin/payment-verification/${contribution.id}`}
                            size="sm"
                        >
                            Review
                        </ButtonLink>
                    )}
                    <ButtonLink
                        href="/admin/contributions"
                        variant="outline"
                        size="sm"
                    >
                        Back
                    </ButtonLink>
                </div>
            }
        >
            <Modal
                open={recording}
                onClose={() => setRecording(false)}
                title="Record payment"
                description="For a payment you have confirmed yourself. It is verified immediately and a receipt is issued."
                footer={
                    <>
                        <Button
                            variant="outline"
                            onClick={() => setRecording(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            disabled={
                                form.processing ||
                                !form.data.paidAt ||
                                !form.data.reference.trim()
                            }
                            onClick={submit}
                        >
                            Record and verify
                        </Button>
                    </>
                }
            >
                <div className="space-y-4">
                    <Input
                        label="Date paid"
                        type="date"
                        required
                        value={form.data.paidAt}
                        onChange={(e) => form.setData('paidAt', e.target.value)}
                        error={form.errors.paidAt}
                    />
                    <Input
                        label="Zelle reference"
                        required
                        value={form.data.reference}
                        onChange={(e) =>
                            form.setData('reference', e.target.value)
                        }
                        error={form.errors.reference}
                    />
                    <Input
                        label="Proof (PDF or JPEG, optional)"
                        type="file"
                        accept=".pdf,.jpg,.jpeg"
                        onChange={(e) =>
                            form.setData('proof', e.target.files?.[0] ?? null)
                        }
                        error={form.errors.proof}
                    />
                    <Textarea
                        label="Note"
                        value={form.data.note}
                        onChange={(e) => form.setData('note', e.target.value)}
                        error={form.errors.note}
                    />
                </div>
            </Modal>
            <Card className="mx-auto max-w-2xl">
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>{contribution.campaign.title}</CardTitle>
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
                    <div className="flex justify-between">
                        <span className="text-ink/60">Amount</span>
                        <span className="font-medium">
                            {formatCurrency(contribution.amountCents / 100)}
                        </span>
                    </div>
                    {contribution.submission && (
                        <>
                            <div className="flex justify-between">
                                <span className="text-ink/60">Reference</span>
                                <span className="font-mono text-xs">
                                    {contribution.submission.reference ?? '—'}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-ink/60">Paid on</span>
                                <span>
                                    {formatDate(contribution.submission.paidAt)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-ink/60">Submitted</span>
                                <span>
                                    {formatDate(
                                        contribution.submission.submittedAt,
                                    )}
                                </span>
                            </div>
                        </>
                    )}
                    {contribution.note && (
                        <p className="text-ink/70">
                            Admin note: {contribution.note}
                        </p>
                    )}
                    {contribution.verifiedAt && (
                        <div className="flex justify-between">
                            <span className="text-ink/60">Verified</span>
                            <span>{formatDate(contribution.verifiedAt)}</span>
                        </div>
                    )}
                    {contribution.rejectionReason && (
                        <p className="text-destructive">
                            {contribution.rejectionReason}
                        </p>
                    )}
                    <ReviewHistory reviews={contribution.reviews} />
                    {contribution.receiptId && (
                        <ButtonLink
                            href={`/admin/receipts/${contribution.receiptId}`}
                            size="sm"
                            variant="outline"
                        >
                            View receipt
                        </ButtonLink>
                    )}
                </CardContent>
            </Card>
        </AdminPage>
    );
}
