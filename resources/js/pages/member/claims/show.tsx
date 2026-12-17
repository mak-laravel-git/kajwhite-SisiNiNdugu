import { useForm, usePage } from '@inertiajs/react';
import { MessageSquareWarning, Send } from 'lucide-react';
import React from 'react';
import {
    document as documentRoute,
    information,
    updatePaymentDetail,
} from '@/actions/App/Http/Controllers/Member/ClaimController';
import { ClaimDocuments } from '@/components/claims/claim-documents';
import {
    ClaimEvidenceField,
    emptyClaimEvidenceFiles,
} from '@/components/claims/claim-evidence-field';
import type { ClaimEvidenceFiles } from '@/components/claims/claim-evidence-field';
import { ClaimTimeline } from '@/components/claims/claim-timeline';
import { ZelleDetailsCard } from '@/components/claims/zelle-details-card';
import type { ZelleDetails } from '@/components/claims/zelle-details-card';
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
import { MemberPage } from '@/components/snn/page';
import type { Claim } from '@/lib/types';
import { submitMultipart } from '@/lib/uploads';
import {
    claimStatusLabel,
    contributionStatusLabel,
    formatCurrency,
    formatDate,
} from '@/lib/utils';
import { show as paymentRoute } from '@/routes/member/claims/payments';

type Props = {
    claim: Claim;
    canAddInformation: boolean;
    paymentDetail: ZelleDetails | null;
    canEditPaymentDetail: boolean;
    familyPayments: {
        id: string;
        memberName: string;
        amountCents: number;
        status: string;
        reviews: Review[];
    }[];
};

function Row({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div className="flex justify-between gap-4">
            <span className="text-ink/60">{label}</span>
            <span className="text-right font-medium">{children}</span>
        </div>
    );
}

export default function ClaimDetailPage() {
    const {
        claim,
        canAddInformation,
        paymentDetail,
        canEditPaymentDetail,
        familyPayments,
    } = usePage<Props>().props;
    const form = useForm<{ note: string; documents: ClaimEvidenceFiles }>({
        note: '',
        documents: emptyClaimEvidenceFiles(),
    });
    const errors = form.errors as Record<string, string | undefined>;

    const handleReply = (e: React.FormEvent) => {
        e.preventDefault();
        submitMultipart(form, information.url(Number(claim.id)), {
            errorMessage: 'Please fix the highlighted fields.',
            onSuccess: () => form.reset(),
        });
    };

    return (
        <MemberPage
            title={claim.claimReference}
            description={`Claim for ${claim.deceasedName}`}
            breadcrumbs={[
                { label: 'Dashboard', href: '/member/dashboard' },
                { label: 'Claims', href: '/member/claims' },
                { label: claim.claimReference },
            ]}
        >
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    {canAddInformation && (
                        <Card className="border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <MessageSquareWarning className="h-4 w-4 text-amber-700 dark:text-amber-300" />
                                    SNN needs more information
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {claim.adminNotes && (
                                    <p className="mb-4 rounded-md bg-card p-3 text-sm whitespace-pre-line text-ink/80">
                                        {claim.adminNotes}
                                    </p>
                                )}
                                <form
                                    onSubmit={handleReply}
                                    className="space-y-4"
                                >
                                    <Textarea
                                        label="Your reply"
                                        required
                                        rows={3}
                                        value={form.data.note}
                                        onChange={(e) =>
                                            form.setData('note', e.target.value)
                                        }
                                        error={form.errors.note}
                                    />
                                    <ClaimEvidenceField
                                        files={form.data.documents}
                                        onChange={(documents) =>
                                            form.setData('documents', documents)
                                        }
                                        errors={errors}
                                    />
                                    <div className="flex justify-end">
                                        <Button
                                            type="submit"
                                            disabled={form.processing}
                                            leftIcon={
                                                <Send className="h-4 w-4" />
                                            }
                                        >
                                            {form.processing
                                                ? 'Sending...'
                                                : 'Send reply'}
                                        </Button>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    )}

                    <Card>
                        <CardHeader>
                            <CardTitle>Claim Information</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <Row label="Reference">
                                <span className="font-mono text-brand">
                                    {claim.claimReference}
                                </span>
                            </Row>
                            <Row label="Deceased">{claim.deceasedName}</Row>
                            <Row label="Relationship">
                                <span className="capitalize">
                                    {claim.relationship}
                                </span>
                            </Row>
                            <Row label="Date of Death">
                                {formatDate(claim.dateOfDeath)}
                            </Row>
                            <Row label="Submitted">
                                {formatDate(claim.submittedAt)}
                            </Row>
                            <Row label="Status">
                                <StatusBadge
                                    status={claim.status}
                                    labelMap={claimStatusLabel}
                                />
                            </Row>
                            <div className="border-t border-sage/70 pt-3">
                                <p className="mb-1 text-xs text-ink/60">
                                    Description
                                </p>
                                <p className="text-sm break-words whitespace-pre-line text-ink/80">
                                    {claim.description}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Next of Kin</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <Row label="Name">{claim.nextOfKinName}</Row>
                            <Row label="Contact">{claim.nextOfKinContact}</Row>
                        </CardContent>
                    </Card>

                    <ZelleDetailsCard
                        details={paymentDetail}
                        updateUrl={updatePaymentDetail.url(Number(claim.id))}
                        canEdit={canEditPaymentDetail}
                    />

                    {familyPayments.length > 0 && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Payments to your family</CardTitle>
                            </CardHeader>
                            <CardContent className="divide-y divide-sage/70 text-sm">
                                {familyPayments.map((payment) => {
                                    const review = payment.reviews.at(-1);

                                    return (
                                        <div
                                            key={payment.id}
                                            className="flex flex-wrap items-center justify-between gap-2 py-3"
                                        >
                                            <div>
                                                <p className="font-medium">
                                                    {payment.memberName} ·{' '}
                                                    {formatCurrency(
                                                        payment.amountCents /
                                                            100,
                                                    )}
                                                </p>
                                                {review &&
                                                    payment.status !==
                                                        'submitted' && (
                                                        <p className="text-ink/60">
                                                            {review.action ===
                                                            'verified'
                                                                ? 'Verified'
                                                                : 'Rejected'}{' '}
                                                            by {review.name}
                                                        </p>
                                                    )}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <StatusBadge
                                                    status={payment.status}
                                                    labelMap={
                                                        contributionStatusLabel
                                                    }
                                                />
                                                <ButtonLink
                                                    href={paymentRoute.url({
                                                        claim: Number(claim.id),
                                                        obligation: Number(
                                                            payment.id,
                                                        ),
                                                    })}
                                                    size="sm"
                                                    variant="outline"
                                                >
                                                    {payment.status ===
                                                    'submitted'
                                                        ? 'Review'
                                                        : 'View'}
                                                </ButtonLink>
                                            </div>
                                        </div>
                                    );
                                })}
                            </CardContent>
                        </Card>
                    )}

                    <Card>
                        <CardHeader>
                            <CardTitle>Supporting Documents</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ClaimDocuments
                                documents={claim.supportingDocuments}
                                evidenceBatches={claim.evidenceBatches}
                                urlFor={(id) =>
                                    documentRoute.url({
                                        claim: Number(claim.id),
                                        document: Number(id),
                                    })
                                }
                            />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Status Timeline</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ClaimTimeline events={claim.timeline} />
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>What happens next</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-ink/70">
                                {nextStep(claim.status)}
                            </p>
                        </CardContent>
                    </Card>

                    {claim.adminNotes && !canAddInformation && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Note from SNN</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm whitespace-pre-line text-ink/70">
                                    {claim.adminNotes}
                                </p>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>
        </MemberPage>
    );
}

function nextStep(status: Claim['status']): string {
    switch (status) {
        case 'submitted':
            return 'Your claim is waiting for an SNN reviewer. You will see the outcome here.';
        case 'under_review':
            return 'An SNN reviewer is verifying your claim, the relationship and your next of kin.';
        case 'additional_info_required':
            return 'Please answer the request above so the review can continue.';
        case 'approved':
            return 'Your claim is approved. SNN will set up the support campaign for the verified next of kin.';
        case 'rejected':
            return 'This claim was not approved. See the note from SNN for the reason.';
        default:
            return 'A support campaign has been created for this claim.';
    }
}
