import { useForm, usePage } from '@inertiajs/react';
import { Info, Upload } from 'lucide-react';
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
import { Alert, AlertDescription } from '@/components/ui/alert';
import { formatCurrency, formatDate, joiningFeeStatusLabel } from '@/lib/utils';
import { submit as submitJoiningFee } from '@/routes/member/joining-fee';

type JoiningFeePageProps = {
    joiningFee: {
        hasObligation: boolean;
        amountCents: number;
        amountDollars: number;
        label: string;
        dueDate: string | null;
        isOverdue: boolean;
        history: {
            id: string;
            label: string;
            amountCents: number;
            status: string;
            dueDate: string | null;
            isOverdue: boolean;
            verifiedAt: string | null;
        }[];
        status: string | null;
        rejectionReason: string | null;
        zelle: {
            recipientName: string | null;
            handle: string | null;
            bankName: string | null;
            qrUrl: string | null;
            instructions: string | null;
            pending: boolean;
        };
        submission: {
            paidAt: string | null;
            reference: string | null;
            originalName: string | null;
            submittedAt: string | null;
        } | null;
        canSubmit: boolean;
    };
};

type SubmitForm = {
    paidAt: string;
    reference: string;
    proof: File | null;
};

export default function JoiningFeePage() {
    const { joiningFee, isApprovedMember } =
        usePage<JoiningFeePageProps>().props;
    const form = useForm<SubmitForm>({
        paidAt: joiningFee.submission?.paidAt ?? '',
        reference: joiningFee.submission?.reference ?? '',
        proof: null,
    });

    if (!joiningFee.hasObligation) {
        return (
            <MemberPage title="Annual Fee" description="Annual membership fee">
                <Card>
                    <CardContent className="py-10 text-sm text-ink/60">
                        No membership fee is on file for your account yet.
                        Contact an administrator if you believe this is an
                        error.
                    </CardContent>
                </Card>
            </MemberPage>
        );
    }

    const isVerified =
        joiningFee.status === 'verified' || joiningFee.status === 'exempt';
    const isPending = joiningFee.status === 'submitted';

    const onSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        form.post(submitJoiningFee.url(), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => form.setData('proof', null),
        });
    };

    return (
        <MemberPage
            title="Annual Fee"
            description="Pay your annual membership fee via Zelle, then submit confirmation"
        >
            <div className="mx-auto max-w-2xl space-y-6">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>{joiningFee.label}</CardTitle>
                        {joiningFee.status && (
                            <StatusBadge
                                status={
                                    joiningFee.isOverdue
                                        ? 'overdue'
                                        : joiningFee.status
                                }
                                labelMap={joiningFeeStatusLabel}
                            />
                        )}
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                                <p className="text-xs text-ink/50">Amount</p>
                                <p className="text-lg font-semibold text-brand">
                                    {formatCurrency(joiningFee.amountDollars)}
                                </p>
                            </div>
                            {joiningFee.dueDate && (
                                <div>
                                    <p className="text-xs text-ink/50">
                                        Due date
                                    </p>
                                    <p className="text-lg font-semibold text-brand">
                                        {formatDate(joiningFee.dueDate)}
                                    </p>
                                </div>
                            )}
                        </div>
                        {joiningFee.isOverdue && (
                            <Alert>
                                <Info />
                                <AlertDescription className="text-destructive">
                                    This fee is overdue. Paying late starts a
                                    new probationary period, and a fee still
                                    unpaid 30 days after the due date removes
                                    your membership permanently.
                                </AlertDescription>
                            </Alert>
                        )}
                        {joiningFee.rejectionReason && (
                            <Alert>
                                <Info />
                                <AlertDescription className="text-destructive">
                                    {joiningFee.rejectionReason}
                                </AlertDescription>
                            </Alert>
                        )}
                        {joiningFee.submission && (
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <p className="text-xs text-ink/50">
                                        Payment date
                                    </p>
                                    <p className="font-medium">
                                        {joiningFee.submission.paidAt
                                            ? formatDate(
                                                  joiningFee.submission.paidAt,
                                              )
                                            : '—'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-ink/50">
                                        Reference
                                    </p>
                                    <p className="font-medium">
                                        {joiningFee.submission.reference ?? '—'}
                                    </p>
                                </div>
                                {joiningFee.submission.submittedAt && (
                                    <div>
                                        <p className="text-xs text-ink/50">
                                            Submitted
                                        </p>
                                        <p className="font-medium">
                                            {formatDate(
                                                joiningFee.submission
                                                    .submittedAt,
                                            )}
                                        </p>
                                    </div>
                                )}
                                {joiningFee.submission.originalName && (
                                    <div>
                                        <p className="text-xs text-ink/50">
                                            Proof file
                                        </p>
                                        <p className="font-medium">
                                            {joiningFee.submission.originalName}
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Zelle payment</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        {joiningFee.zelle.pending ? (
                            <Alert>
                                <Info />
                                <AlertDescription>
                                    {joiningFee.zelle.instructions}
                                </AlertDescription>
                            </Alert>
                        ) : (
                            <div className="space-y-2">
                                {joiningFee.zelle.recipientName && (
                                    <p>
                                        <span className="text-ink/50">
                                            Recipient:{' '}
                                        </span>
                                        <span className="font-medium">
                                            {joiningFee.zelle.recipientName}
                                        </span>
                                    </p>
                                )}
                                {joiningFee.zelle.handle && (
                                    <p>
                                        <span className="text-ink/50">
                                            Zelle:{' '}
                                        </span>
                                        <span className="font-medium">
                                            {joiningFee.zelle.handle}
                                        </span>
                                    </p>
                                )}
                                {joiningFee.zelle.bankName && (
                                    <p>
                                        <span className="text-ink/50">
                                            Bank:{' '}
                                        </span>
                                        <span className="font-medium">
                                            {joiningFee.zelle.bankName}
                                        </span>
                                    </p>
                                )}
                                {joiningFee.zelle.qrUrl && (
                                    <img
                                        src={joiningFee.zelle.qrUrl}
                                        alt="Zelle QR code"
                                        className="max-h-56 rounded-md border border-sage/70"
                                    />
                                )}
                                {joiningFee.zelle.instructions && (
                                    <p className="text-ink/70">
                                        {joiningFee.zelle.instructions}
                                    </p>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {isVerified ? (
                    <Card>
                        <CardContent className="py-8 text-sm text-success">
                            This fee has been{' '}
                            {joiningFee.status === 'exempt'
                                ? 'marked exempt'
                                : 'verified'}
                            .
                            {!isApprovedMember &&
                                ' An administrator can now approve your application.'}
                        </CardContent>
                    </Card>
                ) : (
                    joiningFee.canSubmit && (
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

                {joiningFee.history.length > 1 && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Fee history</CardTitle>
                        </CardHeader>
                        <CardContent className="divide-y divide-sage/70 text-sm">
                            {joiningFee.history.map((fee) => (
                                <div
                                    key={fee.id}
                                    className="flex items-center justify-between gap-3 py-3"
                                >
                                    <div>
                                        <p className="font-medium">
                                            {fee.label}
                                        </p>
                                        <p className="text-sm text-ink/50">
                                            {formatCurrency(
                                                fee.amountCents / 100,
                                            )}
                                            {fee.dueDate &&
                                                ` · Due ${formatDate(fee.dueDate)}`}
                                        </p>
                                    </div>
                                    <StatusBadge
                                        status={
                                            fee.isOverdue
                                                ? 'overdue'
                                                : fee.status
                                        }
                                        labelMap={joiningFeeStatusLabel}
                                    />
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                )}
            </div>
        </MemberPage>
    );
}
