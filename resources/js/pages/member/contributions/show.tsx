import { useForm, usePage } from '@inertiajs/react';
import { Info, Upload } from 'lucide-react';
import { StatusBadge } from '@/components/snn/badge';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { FileUpload } from '@/components/snn/file-upload';
import { Input } from '@/components/snn/input';
import { MemberPage } from '@/components/snn/page';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
    contributionStatusLabel,
    formatCurrency,
    formatDate,
} from '@/lib/utils';

type ContributionProp = {
    id: string;
    campaignId: string;
    campaignTitle: string;
    amountCents: number;
    amountDollars: number;
    status: string;
    dueAt: string | null;
    rejectionReason: string | null;
    payment: {
        destination: string | null;
        recipientName: string | null;
        handle: string | null;
        instructions: string | null;
        pending: boolean;
        bankName: string | null;
        note: string | null;
        qrUrl: string | null;
    };
    submission: {
        paidAt: string | null;
        reference: string | null;
        originalName: string | null;
        submittedAt: string | null;
    } | null;
    canSubmit: boolean;
    receiptId: string | null;
    reviewedBy: string | null;
};

type Props = {
    contribution: ContributionProp;
};

type SubmitForm = {
    paidAt: string;
    reference: string;
    proof: File | null;
};

export default function MemberContributionShowPage() {
    const { contribution } = usePage<Props>().props;
    const form = useForm<SubmitForm>({
        paidAt: contribution.submission?.paidAt ?? '',
        reference: contribution.submission?.reference ?? '',
        proof: null,
    });

    const isPaid = contribution.status === 'paid';
    const isPending = contribution.status === 'submitted';

    const onSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        form.post(`/member/contributions/${contribution.id}`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => form.setData('proof', null),
        });
    };

    return (
        <MemberPage
            title={contribution.campaignTitle}
            description="Submit Zelle payment confirmation for this campaign"
            breadcrumbs={[
                { label: 'Dashboard', href: '/member/dashboard' },
                { label: 'Contributions', href: '/member/contributions' },
                { label: contribution.campaignTitle },
            ]}
            actions={
                <ButtonLink
                    href={`/member/campaigns/${contribution.campaignId}`}
                    variant="outline"
                    size="sm"
                >
                    Campaign
                </ButtonLink>
            }
        >
            <div className="mx-auto max-w-2xl space-y-6">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Contribution status</CardTitle>
                        <StatusBadge
                            status={contribution.status}
                            labelMap={contributionStatusLabel}
                        />
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div>
                            <p className="text-xs text-ink/50">Amount due</p>
                            <p className="text-lg font-semibold text-brand">
                                {formatCurrency(contribution.amountDollars)}
                            </p>
                        </div>
                        {contribution.dueAt && (
                            <div>
                                <p className="text-xs text-ink/50">Deadline</p>
                                <p className="font-medium">
                                    {formatDate(contribution.dueAt)}
                                </p>
                            </div>
                        )}
                        {contribution.reviewedBy && (
                            <p className="font-medium">
                                {contribution.reviewedBy}
                            </p>
                        )}
                        {contribution.rejectionReason && (
                            <Alert>
                                <Info />
                                <AlertDescription className="text-destructive">
                                    {contribution.rejectionReason}
                                </AlertDescription>
                            </Alert>
                        )}
                        {contribution.submission && (
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <p className="text-xs text-ink/50">
                                        Payment date
                                    </p>
                                    <p className="font-medium">
                                        {contribution.submission.paidAt
                                            ? formatDate(
                                                  contribution.submission
                                                      .paidAt,
                                              )
                                            : '—'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-ink/50">
                                        Reference
                                    </p>
                                    <p className="font-medium">
                                        {contribution.submission.reference ??
                                            '—'}
                                    </p>
                                </div>
                                {contribution.submission.submittedAt && (
                                    <div>
                                        <p className="text-xs text-ink/50">
                                            Submitted
                                        </p>
                                        <p className="font-medium">
                                            {formatDate(
                                                contribution.submission
                                                    .submittedAt,
                                            )}
                                        </p>
                                    </div>
                                )}
                                {contribution.submission.originalName && (
                                    <div>
                                        <p className="text-xs text-ink/50">
                                            Proof file
                                        </p>
                                        <p className="font-medium">
                                            {
                                                contribution.submission
                                                    .originalName
                                            }
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                        {contribution.receiptId && (
                            <ButtonLink
                                href={`/member/receipts/${contribution.receiptId}`}
                                size="sm"
                                variant="outline"
                            >
                                View receipt
                            </ButtonLink>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Zelle payment</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        {contribution.payment.pending ? (
                            <Alert>
                                <Info />
                                <AlertDescription>
                                    {contribution.payment.instructions}
                                </AlertDescription>
                            </Alert>
                        ) : (
                            <div className="space-y-2">
                                {contribution.payment.destination && (
                                    <p>
                                        <span className="text-ink/50">
                                            Destination:{' '}
                                        </span>
                                        <span className="font-medium">
                                            {contribution.payment.destination}
                                        </span>
                                    </p>
                                )}
                                {contribution.payment.recipientName && (
                                    <p>
                                        <span className="text-ink/50">
                                            Recipient:{' '}
                                        </span>
                                        <span className="font-medium">
                                            {contribution.payment.recipientName}
                                        </span>
                                    </p>
                                )}
                                {contribution.payment.handle && (
                                    <p>
                                        <span className="text-ink/50">
                                            Zelle:{' '}
                                        </span>
                                        <span className="font-medium">
                                            {contribution.payment.handle}
                                        </span>
                                    </p>
                                )}
                                {contribution.payment.bankName && (
                                    <p>
                                        <span className="text-ink/50">
                                            Bank:{' '}
                                        </span>
                                        <span className="font-medium">
                                            {contribution.payment.bankName}
                                        </span>
                                    </p>
                                )}
                                {contribution.payment.note && (
                                    <p className="text-ink/70">
                                        {contribution.payment.note}
                                    </p>
                                )}
                                {contribution.payment.qrUrl && (
                                    <img
                                        src={contribution.payment.qrUrl}
                                        alt="Zelle QR code"
                                        className="max-h-56 rounded-md border border-sage/70"
                                    />
                                )}
                                {contribution.payment.instructions &&
                                    !contribution.payment.destination && (
                                        <p className="text-ink/70">
                                            {contribution.payment.instructions}
                                        </p>
                                    )}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {isPaid ? (
                    <Card>
                        <CardContent className="py-8 text-sm text-success">
                            This contribution has been verified.
                        </CardContent>
                    </Card>
                ) : (
                    contribution.canSubmit && (
                        <Card>
                            <CardHeader>
                                <CardTitle>
                                    {isPending
                                        ? 'Update payment confirmation'
                                        : 'Submit payment confirmation'}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={onSubmit} className="space-y-4">
                                    <Input
                                        label="Payment date"
                                        type="date"
                                        required
                                        value={form.data.paidAt}
                                        onChange={(e) =>
                                            form.setData(
                                                'paidAt',
                                                e.target.value,
                                            )
                                        }
                                        error={form.errors.paidAt}
                                    />
                                    <Input
                                        label="Zelle reference / confirmation"
                                        required
                                        value={form.data.reference}
                                        onChange={(e) =>
                                            form.setData(
                                                'reference',
                                                e.target.value,
                                            )
                                        }
                                        error={form.errors.reference}
                                        placeholder="Memo or confirmation ID"
                                    />
                                    <div className="space-y-2">
                                        <FileUpload
                                            label="Proof (PDF or JPEG)"
                                            accept=".pdf,.jpg,.jpeg,image/jpeg,application/pdf"
                                            hint="Upload the Zelle confirmation screenshot or PDF (max 5 MB)"
                                            onFileSelected={(file) =>
                                                form.setData('proof', file)
                                            }
                                        />
                                        {form.data.proof && (
                                            <p className="text-xs text-ink/60">
                                                Selected: {form.data.proof.name}
                                            </p>
                                        )}
                                        {form.errors.proof && (
                                            <p className="text-sm text-destructive">
                                                {form.errors.proof}
                                            </p>
                                        )}
                                    </div>
                                    <Button
                                        type="submit"
                                        disabled={
                                            form.processing || !form.data.proof
                                        }
                                        leftIcon={
                                            <Upload className="h-4 w-4" />
                                        }
                                    >
                                        {form.processing
                                            ? 'Submitting…'
                                            : 'Submit confirmation'}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    )
                )}
            </div>
        </MemberPage>
    );
}
