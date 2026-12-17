import { useForm, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    MessageSquare,
    ShieldCheck,
    XCircle,
} from 'lucide-react';
import React, { useState } from 'react';
import {
    approve,
    document as documentRoute,
    updatePaymentDetail,
    verifyPaymentDetail,
    reject,
    requestInfo,
} from '@/actions/App/Http/Controllers/Admin/ClaimController';
import { ClaimDocuments } from '@/components/claims/claim-documents';
import { ClaimTimeline } from '@/components/claims/claim-timeline';
import { ZelleDetailsCard } from '@/components/claims/zelle-details-card';
import type { ZelleDetails } from '@/components/claims/zelle-details-card';
import { FamilyChangeList } from '@/components/family-change-list';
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
import type { Claim } from '@/lib/types';
import { formatDate, claimStatusLabel } from '@/lib/utils';

type Action = 'approve' | 'reject' | 'request';

const OPEN_STATUSES: Claim['status'][] = [
    'submitted',
    'under_review',
    'additional_info_required',
];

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

export default function AdminClaimDetailPage() {
    const { claim, paymentDetail } = usePage<{
        claim: Claim;
        paymentDetail: ZelleDetails | null;
    }>().props;
    const [action, setAction] = useState<Action | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const form = useForm({ notes: '' });
    const claimId = Number(claim.id);

    const endpoints = {
        approve: approve.url(claimId),
        reject: reject.url(claimId),
        request: requestInfo.url(claimId),
    } as const;

    const cancel = () => {
        setAction(null);
        setConfirmOpen(false);
        form.reset();
        form.clearErrors();
    };

    const submit = () => {
        if (!action) {
            return;
        }

        form.post(endpoints[action], {
            preserveScroll: true,
            onSuccess: cancel,
            onFinish: () => setConfirmOpen(false),
        });
    };

    const isOpen = OPEN_STATUSES.includes(claim.status);

    return (
        <AdminPage
            title={claim.claimReference}
            description={`Claim for ${claim.deceasedName}`}
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Claims', href: '/admin/claims' },
                { label: claim.claimReference },
            ]}
        >
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Claim Information</CardTitle>
                            <StatusBadge
                                status={claim.status}
                                labelMap={claimStatusLabel}
                            />
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <Row label="Member">
                                <ButtonLink
                                    href={`/admin/members/${claim.memberId}`}
                                    variant="ghost"
                                    size="sm"
                                    className="h-auto p-0"
                                >
                                    {claim.memberName}
                                </ButtonLink>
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
                            <CardTitle>Next of Kin (payee)</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <Row label="Name">{claim.nextOfKinName}</Row>
                            <Row label="Contact">{claim.nextOfKinContact}</Row>
                            {claim.nextOfKinMatch === false && (
                                <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
                                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                                    <p>
                                        Payee details differ from the
                                        member&apos;s registered next of kin.
                                        Confirm before approving.
                                    </p>
                                </div>
                            )}
                            <p className="pt-1 text-xs text-ink/50">
                                Funds go to the verified next of kin only.
                            </p>
                        </CardContent>
                    </Card>

                    <ZelleDetailsCard
                        details={paymentDetail}
                        updateUrl={updatePaymentDetail.url(claimId)}
                        verifyUrl={verifyPaymentDetail.url(claimId)}
                        canEdit
                    />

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
                                        claim: claimId,
                                        document: Number(id),
                                    })
                                }
                            />
                            <p className="mt-3 text-xs text-ink/50">
                                Private evidence: original files and each
                                information-reply batch are listed separately.
                            </p>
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
                    {(claim.familyChanges?.length ?? 0) > 0 && (
                        <Card className="border-l-4 border-l-gold">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                                    Family record changed
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-ink/70">
                                    A record with this name was added or changed
                                    after registration. Check the relationship
                                    against the documents.
                                </p>
                                <FamilyChangeList
                                    changes={claim.familyChanges ?? []}
                                />
                            </CardContent>
                        </Card>
                    )}
                    <Card>
                        <CardHeader>
                            <CardTitle>Verification</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <div className="flex items-start gap-2">
                                {claim.familyRecordMatch ? (
                                    <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
                                ) : (
                                    <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
                                )}
                                <p className="text-ink/70">
                                    {claim.familyRecordMatch
                                        ? "Matches a relative in the member's family record."
                                        : "No matching relative in the member's family record. Verify the relationship with documents."}
                                </p>
                            </div>
                            <div className="flex items-start gap-2">
                                {claim.memberEligible ? (
                                    <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
                                ) : (
                                    <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
                                )}
                                <p className="text-ink/70">
                                    {claim.memberEligible
                                        ? 'The member is currently eligible.'
                                        : 'The member is not currently eligible for bereavement support.'}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    {isOpen && (
                        <Card className="border-l-4 border-l-gold">
                            <CardHeader>
                                <CardTitle>Review Claim</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <Button
                                    className="w-full"
                                    onClick={() => setAction('approve')}
                                    leftIcon={
                                        <CheckCircle2 className="h-4 w-4" />
                                    }
                                >
                                    Approve Claim
                                </Button>
                                <Button
                                    className="w-full"
                                    variant="danger"
                                    onClick={() => setAction('reject')}
                                    leftIcon={<XCircle className="h-4 w-4" />}
                                >
                                    Reject Claim
                                </Button>
                                <Button
                                    className="w-full"
                                    variant="outline"
                                    onClick={() => setAction('request')}
                                    leftIcon={
                                        <MessageSquare className="h-4 w-4" />
                                    }
                                >
                                    Request Info
                                </Button>
                            </CardContent>
                        </Card>
                    )}

                    {claim.status === 'approved' && (
                        <Card className="border-l-4 border-l-success">
                            <CardHeader>
                                <CardTitle>Next step</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <p className="text-xs text-ink/60">
                                    This claim is approved. Create a support
                                    campaign for the verified next of kin.
                                </p>
                                <ButtonLink
                                    href={`/admin/campaigns/create?claim=${claim.id}`}
                                    size="sm"
                                >
                                    Create campaign
                                </ButtonLink>
                            </CardContent>
                        </Card>
                    )}

                    {claim.status === 'campaign_created' &&
                        claim.relatedCampaignId && (
                            <Card className="border-l-4 border-l-success">
                                <CardHeader>
                                    <CardTitle>Campaign linked</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <ButtonLink
                                        href={`/admin/campaigns/${claim.relatedCampaignId}`}
                                        size="sm"
                                        variant="outline"
                                    >
                                        View campaign
                                    </ButtonLink>
                                </CardContent>
                            </Card>
                        )}

                    {action && (
                        <Card>
                            <CardContent className="space-y-3">
                                <Textarea
                                    label={
                                        action === 'reject'
                                            ? 'Rejection reason (shown to the member)'
                                            : action === 'request'
                                              ? 'What is needed (shown to the member)'
                                              : 'Note (optional, shown to the member)'
                                    }
                                    required={action !== 'approve'}
                                    value={form.data.notes}
                                    onChange={(e) =>
                                        form.setData('notes', e.target.value)
                                    }
                                    error={form.errors.notes}
                                    rows={3}
                                />
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={cancel}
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
                                        disabled={form.processing}
                                        onClick={() =>
                                            action === 'request'
                                                ? submit()
                                                : setConfirmOpen(true)
                                        }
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
                onConfirm={submit}
                title={
                    action === 'approve'
                        ? 'Approve this claim?'
                        : 'Reject this claim?'
                }
                description={
                    action === 'approve'
                        ? 'The decision is final and visible to the member on their claim page.'
                        : 'The decision is final and the member will see your reason on their claim page.'
                }
                confirmLabel="Confirm"
                danger={action === 'reject'}
            />
        </AdminPage>
    );
}
