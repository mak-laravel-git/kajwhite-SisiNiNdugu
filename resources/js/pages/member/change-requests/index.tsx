import { usePage } from '@inertiajs/react';
import { FilePenLine, Plus } from 'lucide-react';
import React from 'react';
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
import { formatDateTime } from '@/lib/utils';

type ProposedSnapshot = {
    profile?: Record<string, unknown>;
    nextOfKin?: Record<string, unknown>;
    family?: {
        add?: unknown[];
        update?: unknown[];
        remove?: unknown[];
    };
};

type ChangeRequestRow = {
    id: string;
    status: 'pending' | 'applied' | 'declined';
    message: string;
    proposed?: ProposedSnapshot;
    adminResponse: string | null;
    submittedAt: string | null;
    resolvedAt: string | null;
    reviewerName: string | null;
};

const statusLabel: Record<ChangeRequestRow['status'], string> = {
    pending: 'Pending',
    applied: 'Approved',
    declined: 'Rejected',
};

function proposedSectionsSummary(proposed?: ProposedSnapshot): string {
    if (!proposed) {
        return '';
    }

    const parts: string[] = [];

    if (proposed.profile) {
        parts.push(
            Object.prototype.hasOwnProperty.call(proposed.profile, 'email')
                ? 'Profile (incl. email)'
                : 'Profile',
        );
    }

    if (proposed.nextOfKin) {
        parts.push('Next of kin');
    }

    const family = proposed.family;
    const hasFamily =
        family !== undefined &&
        ((family.add?.length ?? 0) > 0 ||
            (family.update?.length ?? 0) > 0 ||
            (family.remove?.length ?? 0) > 0);

    if (hasFamily) {
        parts.push('Family');
    }

    return parts.join(' · ');
}

export default function MemberChangeRequestsIndexPage() {
    const {
        requests: rawRequests,
        pendingRequestId,
        canEditMembershipInfo = false,
    } = usePage<{
        requests?: ChangeRequestRow[];
        pendingRequestId: number | null;
        canEditMembershipInfo?: boolean;
    }>().props;

    const requests = Array.isArray(rawRequests) ? rawRequests : [];

    return (
        <MemberPage
            title="Change Requests"
            description="Requests to update your membership application information"
            actions={
                !canEditMembershipInfo && !pendingRequestId ? (
                    <ButtonLink
                        href="/member/change-requests/create"
                        size="sm"
                        leftIcon={<Plus className="h-4 w-4" />}
                    >
                        Request a change
                    </ButtonLink>
                ) : undefined
            }
        >
            {requests.length === 0 ? (
                <EmptyState
                    icon={<FilePenLine className="h-6 w-6" />}
                    title="No change requests yet"
                    description={
                        canEditMembershipInfo
                            ? 'You can edit your information directly from Profile, Family, and Next of Kin.'
                            : 'When you need updates, submit a request for an administrator to review.'
                    }
                    action={
                        !canEditMembershipInfo ? (
                            <ButtonLink href="/member/change-requests/create">
                                Request a change
                            </ButtonLink>
                        ) : undefined
                    }
                />
            ) : (
                <div className="space-y-4">
                    {requests.map((row) => {
                        const sections = proposedSectionsSummary(row.proposed);

                        return (
                            <Card key={row.id}>
                                <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                                    <div>
                                        <CardTitle className="text-base">
                                            Submitted{' '}
                                            {row.submittedAt
                                                ? formatDateTime(row.submittedAt)
                                                : '—'}
                                        </CardTitle>
                                        {sections !== '' && (
                                            <p className="mt-1 text-xs text-ink/60">
                                                {sections}
                                            </p>
                                        )}
                                        {row.resolvedAt && (
                                            <p className="mt-1 text-xs text-ink/50">
                                                Resolved{' '}
                                                {formatDateTime(row.resolvedAt)}
                                                {row.reviewerName
                                                    ? ` by ${row.reviewerName}`
                                                    : ''}
                                            </p>
                                        )}
                                    </div>
                                    <StatusBadge
                                        status={row.status}
                                        labelMap={statusLabel}
                                    />
                                </CardHeader>
                                <CardContent className="space-y-3 text-sm">
                                    <div>
                                        <p className="text-xs text-ink/50">
                                            Your note
                                        </p>
                                        <p className="whitespace-pre-wrap text-ink">
                                            {row.message}
                                        </p>
                                    </div>
                                    {row.adminResponse && (
                                        <div className="rounded-md bg-sage/40 p-3">
                                            <p className="text-xs text-ink/50">
                                                Administrator response
                                            </p>
                                            <p className="mt-1 whitespace-pre-wrap text-ink">
                                                {row.adminResponse}
                                            </p>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}
        </MemberPage>
    );
}
