import { useForm, usePage } from '@inertiajs/react';
import { Check, X } from 'lucide-react';
import React, { useState } from 'react';
import { FamilyChangeList } from '@/components/family-change-list';
import type { FamilyChange } from '@/components/family-change-list';
import InputError from '@/components/input-error';
import { StatusBadge } from '@/components/snn/badge';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Textarea } from '@/components/snn/input';
import Link from '@/components/snn/link';
import { AdminPage } from '@/components/snn/page';
import { formatDateTime } from '@/lib/utils';

type ProfileSlice = {
    name?: string;
    email?: string;
    phone?: string;
    country?: string;
    state?: string;
    city?: string;
};

type KinSlice = {
    name: string;
    relationship: string;
    contactNumber: string;
};

type FamilyRow = {
    id: string;
    name: string;
    relationship: string;
};

type ChangeRequest = {
    id: string;
    status: string;
    message: string;
    adminResponse: string | null;
    submittedAt: string | null;
    resolvedAt: string | null;
    reviewerName: string | null;
    member: {
        id: string;
        fullName: string;
        email: string;
        membershipNumber: number | null;
    };
    proposed: {
        profile?: ProfileSlice;
        nextOfKin?: KinSlice;
        family?: {
            add: { name: string; relationship: string }[];
            update: FamilyRow[];
            remove: string[];
        };
    };
    current: {
        profile: ProfileSlice & { name: string; email: string };
        nextOfKin: KinSlice;
        family: FamilyRow[];
    };
};

type PreviousRequest = {
    id: string;
    status: string;
    message: string;
    submittedAt: string | null;
    resolvedAt: string | null;
    adminResponse: string | null;
    reviewerName: string | null;
    sections: string[];
};

const sectionLabel: Record<string, string> = {
    profile: 'Profile',
    next_of_kin: 'Next of kin',
    family: 'Family',
};

const statusLabel: Record<string, string> = {
    pending: 'Pending',
    applied: 'Applied',
    declined: 'Declined',
};

const relationshipLabel = (value: string) =>
    value.charAt(0).toUpperCase() + value.slice(1);

function DiffRow({
    label,
    current,
    proposed,
}: {
    label: string;
    current: string;
    proposed: string;
}) {
    const changed = current !== proposed;

    return (
        <div className="grid gap-1 border-b border-sage/50 py-2 text-sm sm:grid-cols-3">
            <div className="text-ink/50">{label}</div>
            <div className="text-ink/70">{current || '—'}</div>
            <div className={changed ? 'font-medium text-brand' : 'text-ink'}>
                {proposed || '—'}
            </div>
        </div>
    );
}

export default function AdminChangeRequestShowPage() {
    const { changeRequest, familyHistory, previousRequests } = usePage<{
        changeRequest: ChangeRequest;
        familyHistory: FamilyChange[];
        previousRequests: PreviousRequest[];
    }>().props;
    const [declineOpen, setDeclineOpen] = useState(false);
    const applyForm = useForm({ notes: '' });
    const declineForm = useForm({ notes: '' });
    const isPending = changeRequest.status === 'pending';

    const apply = () => {
        applyForm.post(`/admin/change-requests/${changeRequest.id}/apply`, {
            preserveScroll: true,
        });
    };

    const decline = (e: React.FormEvent) => {
        e.preventDefault();
        declineForm.post(`/admin/change-requests/${changeRequest.id}/decline`, {
            preserveScroll: true,
        });
    };

    const proposedProfile = changeRequest.proposed.profile;
    const proposedKin = changeRequest.proposed.nextOfKin;
    const proposedFamily = changeRequest.proposed.family;
    const currentFamilyById = new Map(
        changeRequest.current.family.map((row) => [row.id, row]),
    );

    return (
        <AdminPage
            title={`Change request — ${changeRequest.member.fullName}`}
            description="Review proposed membership information updates"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Change Requests', href: '/admin/change-requests' },
                { label: changeRequest.member.fullName },
            ]}
            actions={
                <>
                    <ButtonLink
                        href={`/admin/members/${changeRequest.member.id}`}
                        variant="outline"
                        size="sm"
                    >
                        View member
                    </ButtonLink>
                    <StatusBadge
                        status={changeRequest.status}
                        labelMap={statusLabel}
                    />
                </>
            }
        >
            <div className="mb-6 grid gap-4 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Member note</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                        <p className="whitespace-pre-wrap">
                            {changeRequest.message}
                        </p>
                        <p className="text-xs text-ink/50">
                            Submitted{' '}
                            {changeRequest.submittedAt
                                ? formatDateTime(changeRequest.submittedAt)
                                : '—'}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Status</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                        <StatusBadge
                            status={changeRequest.status}
                            labelMap={statusLabel}
                        />
                        {changeRequest.resolvedAt && (
                            <p className="text-xs text-ink/50">
                                Resolved{' '}
                                {formatDateTime(changeRequest.resolvedAt)}
                                {changeRequest.reviewerName
                                    ? ` by ${changeRequest.reviewerName}`
                                    : ''}
                            </p>
                        )}
                        {changeRequest.adminResponse && (
                            <p className="whitespace-pre-wrap text-ink">
                                {changeRequest.adminResponse}
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>

            {proposedProfile && (
                <Card className="mb-4">
                    <CardHeader>
                        <CardTitle>Profile changes</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="mb-2 hidden text-xs font-medium text-ink/50 sm:grid sm:grid-cols-3">
                            <span>Field</span>
                            <span>Current</span>
                            <span>Proposed</span>
                        </div>
                        {(
                            [
                                'name',
                                'email',
                                'phone',
                                'country',
                                'state',
                                'city',
                            ] as const
                        )
                            .filter((key) => key in proposedProfile)
                            .map((key) => (
                                <DiffRow
                                    key={key}
                                    label={key}
                                    current={String(
                                        changeRequest.current.profile[key] ??
                                            '',
                                    )}
                                    proposed={String(
                                        proposedProfile[key] ?? '',
                                    )}
                                />
                            ))}
                    </CardContent>
                </Card>
            )}

            {proposedKin && (
                <Card className="mb-4">
                    <CardHeader>
                        <CardTitle>Next of kin changes</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="mb-2 hidden text-xs font-medium text-ink/50 sm:grid sm:grid-cols-3">
                            <span>Field</span>
                            <span>Current</span>
                            <span>Proposed</span>
                        </div>
                        <DiffRow
                            label="Name"
                            current={changeRequest.current.nextOfKin.name}
                            proposed={proposedKin.name}
                        />
                        <DiffRow
                            label="Relationship"
                            current={
                                changeRequest.current.nextOfKin.relationship
                            }
                            proposed={proposedKin.relationship}
                        />
                        <DiffRow
                            label="Contact"
                            current={
                                changeRequest.current.nextOfKin.contactNumber
                            }
                            proposed={proposedKin.contactNumber}
                        />
                    </CardContent>
                </Card>
            )}

            {proposedFamily && (
                <Card className="mb-4">
                    <CardHeader>
                        <CardTitle>Family changes</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-sm">
                        {(proposedFamily.update?.length ?? 0) > 0 && (
                            <div>
                                <p className="mb-2 text-xs font-medium text-ink/50">
                                    Updates
                                </p>
                                {proposedFamily.update.map((row) => {
                                    const before = currentFamilyById.get(
                                        row.id,
                                    );

                                    return (
                                        <div
                                            key={row.id}
                                            className="mb-2 rounded-md border border-sage/70 p-3"
                                        >
                                            <p>
                                                <span className="text-ink/50">
                                                    From:{' '}
                                                </span>
                                                {before
                                                    ? `${before.name} (${relationshipLabel(before.relationship)})`
                                                    : '—'}
                                            </p>
                                            <p className="font-medium text-brand">
                                                To: {row.name} (
                                                {relationshipLabel(
                                                    row.relationship,
                                                )}
                                                )
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                        {(proposedFamily.add?.length ?? 0) > 0 && (
                            <div>
                                <p className="mb-2 text-xs font-medium text-ink/50">
                                    Additions
                                </p>
                                {proposedFamily.add.map((row, index) => (
                                    <p key={`${row.name}-${index}`}>
                                        {row.name} (
                                        {relationshipLabel(row.relationship)})
                                    </p>
                                ))}
                            </div>
                        )}
                        {(proposedFamily.remove?.length ?? 0) > 0 && (
                            <div>
                                <p className="mb-2 text-xs font-medium text-ink/50">
                                    Removals (not allowed, will be ignored)
                                </p>
                                {proposedFamily.remove.map((id) => {
                                    const before = currentFamilyById.get(id);

                                    return (
                                        <p key={id} className="text-error">
                                            {before
                                                ? `${before.name} (${relationshipLabel(before.relationship)})`
                                                : `Family #${id}`}
                                        </p>
                                    );
                                })}
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}

            <Card className="mb-4">
                <CardHeader>
                    <CardTitle>
                        Family change history ({familyHistory.length})
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {familyHistory.length === 0 ? (
                        <p className="text-sm text-ink/50">
                            No earlier family changes.
                        </p>
                    ) : (
                        <FamilyChangeList changes={familyHistory} />
                    )}
                </CardContent>
            </Card>

            {previousRequests.length > 0 && (
                <Card className="mb-4">
                    <CardHeader>
                        <CardTitle>
                            Earlier requests from this member (
                            {previousRequests.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {previousRequests.map((request) => (
                            <div
                                key={request.id}
                                className="space-y-1 rounded-md border border-sage/70 p-3 text-sm"
                            >
                                <div className="flex flex-wrap items-center gap-2">
                                    <StatusBadge
                                        status={request.status}
                                        labelMap={statusLabel}
                                    />
                                    <span className="text-xs text-ink/50">
                                        Submitted{' '}
                                        {request.submittedAt
                                            ? formatDateTime(
                                                  request.submittedAt,
                                              )
                                            : '—'}
                                        {request.resolvedAt
                                            ? ` · resolved ${formatDateTime(request.resolvedAt)}${request.reviewerName ? ` by ${request.reviewerName}` : ''}`
                                            : ''}
                                    </span>
                                    <Link
                                        href={`/admin/change-requests/${request.id}`}
                                        className="ml-auto text-xs font-medium text-brand hover:underline"
                                    >
                                        Open
                                    </Link>
                                </div>
                                <p className="whitespace-pre-wrap text-ink/80">
                                    {request.message}
                                </p>
                                {request.sections.length > 0 && (
                                    <p className="text-xs text-ink/50">
                                        Asked to change:{' '}
                                        {request.sections
                                            .map((s) => sectionLabel[s] ?? s)
                                            .join(', ')}
                                    </p>
                                )}
                                {request.adminResponse && (
                                    <p className="text-xs whitespace-pre-wrap text-ink/70">
                                        Admin response: {request.adminResponse}
                                    </p>
                                )}
                            </div>
                        ))}
                    </CardContent>
                </Card>
            )}

            {isPending && (
                <Card>
                    <CardHeader>
                        <CardTitle>Admin decision</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Textarea
                            label="Optional note when applying"
                            value={applyForm.data.notes}
                            onChange={(e) =>
                                applyForm.setData('notes', e.target.value)
                            }
                            rows={3}
                        />
                        <div className="flex flex-wrap gap-2">
                            <Button
                                type="button"
                                leftIcon={<Check className="h-4 w-4" />}
                                onClick={apply}
                                disabled={applyForm.processing}
                            >
                                Apply changes
                            </Button>
                            <Button
                                type="button"
                                variant="danger"
                                leftIcon={<X className="h-4 w-4" />}
                                onClick={() => setDeclineOpen((open) => !open)}
                            >
                                Decline
                            </Button>
                        </div>

                        {declineOpen && (
                            <form onSubmit={decline} className="space-y-3">
                                <Textarea
                                    label="Reason for declining"
                                    required
                                    value={declineForm.data.notes}
                                    onChange={(e) =>
                                        declineForm.setData(
                                            'notes',
                                            e.target.value,
                                        )
                                    }
                                    rows={3}
                                />
                                <InputError
                                    message={declineForm.errors.notes}
                                />
                                <Button
                                    type="submit"
                                    variant="danger"
                                    disabled={declineForm.processing}
                                >
                                    Confirm decline
                                </Button>
                            </form>
                        )}
                    </CardContent>
                </Card>
            )}
        </AdminPage>
    );
}
