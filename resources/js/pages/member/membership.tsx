import { usePage } from '@inertiajs/react';
import { CheckCircle2, Clock } from 'lucide-react';
import React from 'react';
import { MembershipHistory } from '@/components/membership-history';
import type { MembershipPeriod } from '@/components/membership-history';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { MemberPage } from '@/components/snn/page';
import { formatDate, membershipStatusLabel } from '@/lib/utils';

interface TimelineEvent {
    key: string;
    label: string;
    at: string | null;
    detail: string | null;
}

interface MembershipData {
    hasProfile: boolean;
    fullName: string;
    membershipNumber: number | string | null;
    status: string | null;
    membershipStatus: string | null;
    eligibilityStatus: string | null;
    appliedAt: string | null;
    approvedAt: string | null;
    membershipHistory: MembershipPeriod[];
    rejectedAt: string | null;
    rejectionReason: string | null;
    removedAt: string | null;
    removalReason: string | null;
    reapplicationEligibleAt: string | null;
    reapply: { canReapply: boolean; reason: string | null } | null;
    probation: {
        startDate: string | null;
        endDate: string | null;
        daysTotal: number;
        daysCompleted: number;
        daysRemaining: number;
        percent: number;
        active: boolean;
    } | null;
    eligibility: {
        isEligible: boolean;
        label: string;
        message: string;
    };
    timeline: TimelineEvent[];
    joiningFee: null;
}

function DetailRow({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div className={ROW_CLASS}>
            <span className="text-ink/60">{label}</span>
            <span className="font-medium break-words text-ink sm:text-right">
                {children}
            </span>
        </div>
    );
}

/** Label above value on phones, label left and value right from `sm`. */
const ROW_CLASS =
    'flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4';

export default function MembershipPage() {
    const { membership } = usePage<{ membership: MembershipData }>().props;

    if (!membership.hasProfile) {
        return (
            <MemberPage
                title="Membership Status"
                description="Your current membership information and progress"
            >
                <EmptyState
                    title="No membership record yet"
                    description="Complete registration to start your membership application."
                />
            </MemberPage>
        );
    }

    const showProbation =
        membership.probation !== null &&
        (membership.probation.active ||
            membership.eligibilityStatus === 'probationary' ||
            Boolean(membership.probation.startDate));

    return (
        <MemberPage
            title="Membership Status"
            description="Your current membership information and progress"
        >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 [&>*]:min-w-0">
                <Card>
                    <CardHeader>
                        <CardTitle>Membership Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <DetailRow label="Member Name">
                            {membership.fullName}
                        </DetailRow>
                        <DetailRow label="Membership Number">
                            {membership.membershipNumber ?? 'Not yet assigned'}
                        </DetailRow>
                        <div className={ROW_CLASS}>
                            <span className="text-ink/60">Status</span>
                            {membership.membershipStatus ? (
                                <StatusBadge
                                    status={membership.membershipStatus}
                                    labelMap={membershipStatusLabel}
                                />
                            ) : (
                                <span className="font-medium">—</span>
                            )}
                        </div>
                        <div className={ROW_CLASS}>
                            <span className="text-ink/60">Eligibility</span>
                            {membership.eligibilityStatus ? (
                                <StatusBadge
                                    status={membership.eligibilityStatus}
                                    labelMap={membershipStatusLabel}
                                />
                            ) : (
                                <span className="font-medium">
                                    {membership.eligibility.label}
                                </span>
                            )}
                        </div>
                        {membership.appliedAt && (
                            <DetailRow label="Registration date">
                                {formatDate(membership.appliedAt)}
                            </DetailRow>
                        )}
                        {membership.membershipHistory[0]?.feePaidAt && (
                            <DetailRow label="Fee payment date">
                                {formatDate(
                                    membership.membershipHistory[0].feePaidAt,
                                )}
                            </DetailRow>
                        )}
                        {membership.approvedAt && (
                            <DetailRow label="Official joining date">
                                {formatDate(membership.approvedAt)}
                            </DetailRow>
                        )}
                        {membership.removedAt && (
                            <DetailRow label="Removed">
                                {formatDate(membership.removedAt)}
                            </DetailRow>
                        )}
                        <p className="border-t border-sage/70 pt-3 text-xs text-ink/60">
                            {membership.eligibility.message}
                        </p>
                        {membership.rejectionReason && (
                            <div className="border-t border-sage/70 pt-2">
                                <p className="mb-1 text-xs text-ink/60">
                                    Rejection reason:
                                </p>
                                <p className="text-sm break-words text-ink">
                                    {membership.rejectionReason}
                                </p>
                            </div>
                        )}
                        {membership.removalReason && (
                            <div className="border-t border-sage/70 pt-2">
                                <p className="mb-1 text-xs text-ink/60">
                                    Removal reason:
                                </p>
                                <p className="text-sm break-words text-ink">
                                    {membership.removalReason}
                                </p>
                            </div>
                        )}
                        {membership.reapplicationEligibleAt && (
                            <div className="border-t border-sage/70 pt-2">
                                <p className="text-xs text-ink/60">
                                    Eligible to reapply on:
                                </p>
                                <p className="text-sm font-medium text-brand">
                                    {formatDate(
                                        membership.reapplicationEligibleAt,
                                    )}
                                </p>
                            </div>
                        )}
                        {membership.reapply?.canReapply && (
                            <ButtonLink href="/member/reapply" size="sm">
                                Reapply for membership
                            </ButtonLink>
                        )}
                        {membership.reapply?.reason && (
                            <div className="space-y-2">
                                <p className="text-xs text-ink/60">
                                    {membership.reapply.reason}
                                </p>
                                <ButtonLink
                                    href="/member/outstanding"
                                    size="sm"
                                    variant="outline"
                                >
                                    Outstanding contributions
                                </ButtonLink>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {membership.membershipHistory.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Membership history</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <MembershipHistory
                                periods={membership.membershipHistory}
                            />
                        </CardContent>
                    </Card>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Annual Membership Fee</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <p className="text-ink/60">
                            Your yearly fee, its due date and past payments are
                            on a separate page.
                        </p>
                        <ButtonLink
                            href="/member/joining-fee"
                            size="sm"
                            variant="outline"
                        >
                            Open annual fee
                        </ButtonLink>
                    </CardContent>
                </Card>

                {showProbation && membership.probation && (
                    <Card className="border-l-4 border-l-info lg:col-span-2">
                        <CardContent>
                            <div className="flex items-start gap-3">
                                <Clock className="mt-0.5 h-5 w-5 flex-shrink-0 text-info" />
                                <div className="flex-1">
                                    <h3 className="font-semibold text-brand">
                                        Probationary Period
                                    </h3>
                                    <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                                        <div>
                                            <p className="text-xs text-ink/50">
                                                Start Date
                                            </p>
                                            <p className="font-medium">
                                                {formatDate(
                                                    membership.probation
                                                        .startDate,
                                                )}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-ink/50">
                                                End Date
                                            </p>
                                            <p className="font-medium">
                                                {formatDate(
                                                    membership.probation
                                                        .endDate,
                                                )}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-ink/50">
                                                Days Remaining
                                            </p>
                                            <p className="font-medium">
                                                {
                                                    membership.probation
                                                        .daysRemaining
                                                }
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mt-3">
                                        <div className="mb-1 flex justify-between text-xs">
                                            <span>Progress</span>
                                            <span>
                                                {membership.probation.percent}%
                                            </span>
                                        </div>
                                        <div className="h-2 overflow-hidden rounded-full bg-sage">
                                            <div
                                                className="h-full rounded-full bg-info"
                                                style={{
                                                    width: `${membership.probation.percent}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )}

                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Membership Timeline</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {membership.timeline.length === 0 ? (
                            <p className="text-sm text-ink/60">
                                No membership events yet.
                            </p>
                        ) : (
                            <ol className="space-y-3">
                                {membership.timeline.map((event) => (
                                    <li
                                        key={event.key}
                                        className="flex gap-3 border-l-2 border-sage pl-3"
                                    >
                                        <div>
                                            <p className="text-sm font-medium text-brand">
                                                {event.label}
                                            </p>
                                            {event.at && (
                                                <p className="text-xs text-ink/50">
                                                    {formatDate(event.at)}
                                                </p>
                                            )}
                                            {event.detail && (
                                                <p className="mt-0.5 text-xs break-words text-ink/70">
                                                    {event.detail}
                                                </p>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </CardContent>
                </Card>

                <Card className="bg-sage/40 lg:col-span-2">
                    <CardContent>
                        <h3 className="mb-3 text-sm font-semibold text-brand">
                            Membership Eligibility Requirements
                        </h3>
                        <ul className="space-y-2 text-sm">
                            <li className="flex items-start gap-2">
                                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
                                <span>
                                    Submit application and pay the annual
                                    membership fee
                                </span>
                            </li>
                            <li className="flex items-start gap-2">
                                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
                                <span>Complete 90-day probationary period</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
                                <span>
                                    Make all required campaign contributions
                                    during probation
                                </span>
                            </li>
                            <li className="flex items-start gap-2">
                                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
                                <span>Avoid overdue contributions</span>
                            </li>
                        </ul>
                    </CardContent>
                </Card>
            </div>
        </MemberPage>
    );
}
