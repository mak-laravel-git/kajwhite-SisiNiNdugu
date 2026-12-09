import { Clock, FileText, CheckCircle2 } from 'lucide-react';
import React from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import Link from '@/components/snn/link';
import { useParams } from '@/components/snn/navigation';
import { MemberPage } from '@/components/snn/page';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import { formatDate, claimStatusLabel } from '@/lib/utils';

export default function ClaimDetailPage() {
    const params = useParams();
    const { user } = useAuth();
    const { data } = useStore();
    const member = user?.memberId
        ? data.members.find((m) => m.id === user.memberId)
        : null;
    const claim = data.claims.find((c) => c.id === params.id);

    if (!member || !claim || claim.memberId !== member.id) {
        return (
            <MemberPage title="Claim not found">
                <Card>
                    <CardContent className="py-10 text-center">
                        <p className="text-ink/60">
                            This claim does not exist or you don't have access.
                        </p>
                        <ButtonLink
                            href="/member/claims"
                            variant="outline"
                            className="mt-4"
                        >
                            Back to Claims
                        </ButtonLink>
                    </CardContent>
                </Card>
            </MemberPage>
        );
    }

    const campaign = claim.relatedCampaignId
        ? data.campaigns.find((c) => c.id === claim.relatedCampaignId)
        : null;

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
                    <Card>
                        <CardHeader>
                            <CardTitle>Claim Information</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <div className="flex justify-between">
                                <span className="text-ink/60">Reference</span>
                                <span className="font-mono font-medium text-brand">
                                    {claim.claimReference}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-ink/60">Deceased</span>
                                <span className="font-medium">
                                    {claim.deceasedName}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-ink/60">
                                    Relationship
                                </span>
                                <span className="font-medium capitalize">
                                    {claim.relationship}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-ink/60">
                                    Date of Death
                                </span>
                                <span className="font-medium">
                                    {formatDate(claim.dateOfDeath)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-ink/60">Submitted</span>
                                <span className="font-medium">
                                    {formatDate(claim.submittedAt)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-ink/60">Status</span>
                                <StatusBadge
                                    status={claim.status}
                                    labelMap={claimStatusLabel}
                                />
                            </div>
                            <div className="border-t border-sage/70 pt-3">
                                <p className="mb-1 text-xs text-ink/60">
                                    Description
                                </p>
                                <p className="text-sm text-ink/80">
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
                            <div className="flex justify-between">
                                <span className="text-ink/60">Name</span>
                                <span className="font-medium">
                                    {claim.nextOfKinName}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-ink/60">Contact</span>
                                <span className="font-medium">
                                    {claim.nextOfKinContact}
                                </span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Supporting Documents</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {claim.supportingDocuments.length > 0 ? (
                                <ul className="space-y-2">
                                    {claim.supportingDocuments.map((d, i) => (
                                        <li
                                            key={i}
                                            className="flex items-center gap-2 rounded-md bg-sage/40 p-2 text-sm"
                                        >
                                            <FileText className="h-4 w-4 text-brand" />
                                            <span className="flex-1 truncate">
                                                {d.name}
                                            </span>
                                            <span className="text-xs text-ink/50">
                                                {d.type}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-ink/50">
                                    No supporting documents uploaded.
                                </p>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Status Timeline</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ol className="space-y-3">
                                {claim.timeline.map((t, i) => (
                                    <li
                                        key={i}
                                        className="flex items-start gap-3"
                                    >
                                        <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                                            {i === claim.timeline.length - 1 ? (
                                                <CheckCircle2 className="h-4 w-4" />
                                            ) : (
                                                <Clock className="h-3 w-3" />
                                            )}
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-ink">
                                                {t.event}
                                            </p>
                                            <p className="text-xs text-ink/50">
                                                {formatDate(t.date)} · {t.actor}
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Related Campaign</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {campaign ? (
                                <div>
                                    <Link
                                        href={`/member/campaigns/${campaign.id}`}
                                        className="text-sm font-medium text-brand hover:underline"
                                    >
                                        {campaign.title}
                                    </Link>
                                    <p className="mt-1 text-xs text-ink/60">
                                        A campaign has been created from this
                                        claim.
                                    </p>
                                </div>
                            ) : (
                                <p className="text-sm text-ink/50">
                                    No campaign has been created yet. You will
                                    be notified when the claim is reviewed.
                                </p>
                            )}
                        </CardContent>
                    </Card>

                    {claim.adminNotes && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Admin Notes</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-ink/70">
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
