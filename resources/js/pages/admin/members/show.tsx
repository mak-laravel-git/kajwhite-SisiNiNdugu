import { useForm, usePage } from '@inertiajs/react';
import { Edit } from 'lucide-react';
import React, { useState } from 'react';
import { terminate } from '@/actions/App/Http/Controllers/Admin/MemberController';
import { remove } from '@/actions/App/Http/Controllers/Admin/MembershipEligibilityController';
import { StatusBadge } from '@/components/snn/badge';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Textarea } from '@/components/snn/input';
import { Modal } from '@/components/snn/modal';
import { AdminPage } from '@/components/snn/page';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { Tabs } from '@/components/snn/tabs';
import type { Member } from '@/lib/types';
import {
    formatDate,
    formatCurrency,
    membershipStatusLabel,
    contributionStatusLabel,
    joiningFeeStatusLabel,
    claimStatusLabel,
} from '@/lib/utils';

export default function AdminMemberDetailPage() {
    const { member, joiningFee, contributions, receipts, claims } = usePage<{
        member: Member | null;
        joiningFee: {
            amountCents: number;
            status: string;
            paymentReference: string | null;
            verifiedAt: string | null;
        } | null;
        contributions: {
            id: string;
            campaignTitle: string;
            amountCents: number;
            status: string;
            submittedAt: string | null;
            verifiedAt: string | null;
        }[];
        receipts: {
            id: string;
            receiptNumber: string;
            type: string;
            amountCents: number;
            paidAt: string | null;
            createdAt: string | null;
        }[];
        claims: {
            id: string;
            claimReference: string;
            deceasedName: string;
            relationship: string;
            status: string;
            submittedAt: string;
        }[];
    }>().props;
    const [ending, setEnding] = useState<'remove' | 'terminate' | null>(null);
    const endForm = useForm({ reason: '' });

    if (!member) {
        return (
            <AdminPage title="Member not found">
                <Card>
                    <CardContent className="py-10 text-center">
                        <ButtonLink href="/admin/members" variant="outline">
                            Back to Members
                        </ButtonLink>
                    </CardContent>
                </Card>
            </AdminPage>
        );
    }

    const canEnd = ['approved', 'suspended'].includes(
        member.membershipStatus ?? '',
    );

    const closeEnding = () => {
        setEnding(null);
        endForm.reset();
        endForm.clearErrors();
    };

    const submitEnding = () => {
        const id = Number(member.id);
        endForm.post(
            ending === 'terminate' ? terminate.url(id) : remove.url(id),
            { onSuccess: closeEnding },
        );
    };

    return (
        <AdminPage
            title={member.fullName}
            description={
                member.membershipNumber
                    ? `Member #${member.membershipNumber}`
                    : 'No membership number'
            }
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Members', href: '/admin/members' },
                { label: member.fullName },
            ]}
            actions={
                <>
                    <ButtonLink
                        href={`/admin/members/${member.id}/edit`}
                        variant="outline"
                        size="sm"
                        leftIcon={<Edit className="h-4 w-4" />}
                    >
                        Edit
                    </ButtonLink>
                    {canEnd && (
                        <>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setEnding('remove')}
                            >
                                Remove
                            </Button>
                            <Button
                                variant="danger"
                                size="sm"
                                onClick={() => setEnding('terminate')}
                            >
                                Terminate
                            </Button>
                        </>
                    )}
                </>
            }
        >
            <Modal
                open={ending !== null}
                onClose={closeEnding}
                title={
                    ending === 'terminate'
                        ? 'Terminate this membership?'
                        : 'Remove this member?'
                }
                description={
                    ending === 'terminate'
                        ? `${member.fullName}'s membership ends permanently. They cannot reapply.`
                        : `${member.fullName} is removed and may reapply after the waiting period.`
                }
                size="sm"
                footer={
                    <>
                        <Button variant="outline" onClick={closeEnding}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            disabled={
                                endForm.processing ||
                                endForm.data.reason.trim() === ''
                            }
                            onClick={submitEnding}
                        >
                            {ending === 'terminate' ? 'Terminate' : 'Remove'}
                        </Button>
                    </>
                }
            >
                <Textarea
                    label="Reason"
                    required
                    value={endForm.data.reason}
                    onChange={(e) => endForm.setData('reason', e.target.value)}
                    error={endForm.errors.reason}
                />
            </Modal>
            <Tabs
                tabs={[
                    {
                        label: 'Overview',
                        value: 'overview',
                        content: (
                            <div className="grid gap-4 lg:grid-cols-2">
                                <Card>
                                    <CardHeader>
                                        <CardTitle>
                                            Personal Information
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-2 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-ink/60">
                                                Full Name
                                            </span>
                                            <span className="font-medium">
                                                {member.fullName}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-ink/60">
                                                Email
                                            </span>
                                            <span className="font-medium">
                                                {member.email}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-ink/60">
                                                Phone
                                            </span>
                                            <span className="font-medium">
                                                {member.phone}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-ink/60">
                                                Location
                                            </span>
                                            <span className="font-medium">
                                                {member.city}, {member.state}
                                            </span>
                                        </div>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Membership</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-2 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-ink/60">
                                                Membership #
                                            </span>
                                            <span className="font-medium">
                                                {member.membershipNumber ?? '—'}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-ink/60">
                                                Status
                                            </span>
                                            <StatusBadge
                                                status={
                                                    member.membershipStatus ??
                                                    member.status
                                                }
                                                labelMap={membershipStatusLabel}
                                            />
                                        </div>
                                        {member.eligibilityStatus && (
                                            <div className="flex justify-between">
                                                <span className="text-ink/60">
                                                    Eligibility
                                                </span>
                                                <StatusBadge
                                                    status={
                                                        member.eligibilityStatus
                                                    }
                                                    labelMap={
                                                        membershipStatusLabel
                                                    }
                                                />
                                            </div>
                                        )}
                                        <div className="flex justify-between">
                                            <span className="text-ink/60">
                                                Applied
                                            </span>
                                            <span className="font-medium">
                                                {formatDate(member.appliedAt)}
                                            </span>
                                        </div>
                                        {member.approvedAt && (
                                            <div className="flex justify-between">
                                                <span className="text-ink/60">
                                                    Approved
                                                </span>
                                                <span className="font-medium">
                                                    {formatDate(
                                                        member.approvedAt,
                                                    )}
                                                </span>
                                            </div>
                                        )}
                                        {member.historicalContributionCents !=
                                            null && (
                                            <div className="flex justify-between">
                                                <span className="text-ink/60">
                                                    Imported contribution total
                                                </span>
                                                <span className="font-medium">
                                                    {formatCurrency(
                                                        member.historicalContributionCents /
                                                            100,
                                                    )}
                                                </span>
                                            </div>
                                        )}
                                        {member.probationEndDate && (
                                            <div className="flex justify-between">
                                                <span className="text-ink/60">
                                                    Probation Ends
                                                </span>
                                                <span className="font-medium">
                                                    {formatDate(
                                                        member.probationEndDate,
                                                    )}
                                                </span>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Next of Kin</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-2 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-ink/60">
                                                Name
                                            </span>
                                            <span className="font-medium">
                                                {member.nextOfKin.name}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-ink/60">
                                                Relationship
                                            </span>
                                            <span className="font-medium">
                                                {member.nextOfKin.relationship}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-ink/60">
                                                Contact
                                            </span>
                                            <span className="font-medium">
                                                {member.nextOfKin.contactNumber}
                                            </span>
                                        </div>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Family</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        {member.family.length > 0 ? (
                                            <ul className="space-y-1 text-sm">
                                                {member.family.map((f) => (
                                                    <li
                                                        key={f.id}
                                                        className="flex justify-between"
                                                    >
                                                        <span className="text-xs text-gold-dark capitalize">
                                                            {f.relationship}
                                                        </span>
                                                        <span className="font-medium">
                                                            {f.name}
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <p className="text-sm text-ink/50">
                                                No family members.
                                            </p>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>
                        ),
                    },
                    {
                        label: 'Joining Fee',
                        value: 'jf',
                        content: (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Joining Fee</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2 text-sm">
                                    {joiningFee ? (
                                        <>
                                            <div className="flex justify-between">
                                                <span className="text-ink/60">
                                                    Amount
                                                </span>
                                                <span className="font-medium">
                                                    {formatCurrency(
                                                        joiningFee.amountCents /
                                                            100,
                                                    )}
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-ink/60">
                                                    Status
                                                </span>
                                                <StatusBadge
                                                    status={joiningFee.status}
                                                    labelMap={
                                                        joiningFeeStatusLabel
                                                    }
                                                />
                                            </div>
                                            {joiningFee.paymentReference && (
                                                <div className="flex justify-between">
                                                    <span className="text-ink/60">
                                                        Reference
                                                    </span>
                                                    <span className="font-medium">
                                                        {
                                                            joiningFee.paymentReference
                                                        }
                                                    </span>
                                                </div>
                                            )}
                                            {joiningFee.verifiedAt && (
                                                <div className="flex justify-between">
                                                    <span className="text-ink/60">
                                                        Verified
                                                    </span>
                                                    <span className="font-medium">
                                                        {formatDate(
                                                            joiningFee.verifiedAt,
                                                        )}
                                                    </span>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <p className="text-ink/50">
                                            No joining fee record.
                                        </p>
                                    )}
                                </CardContent>
                            </Card>
                        ),
                    },
                    {
                        label: 'Contributions',
                        value: 'contributions',
                        content: (
                            <Table
                                headers={[
                                    'Campaign',
                                    'Amount',
                                    'Status',
                                    'Submitted',
                                    'Verified',
                                ]}
                            >
                                {contributions.length > 0 ? (
                                    contributions.map((c) => (
                                        <TableRow key={c.id}>
                                            <TableCell className="text-sm">
                                                {c.campaignTitle}
                                            </TableCell>
                                            <TableCell>
                                                {formatCurrency(
                                                    c.amountCents / 100,
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <StatusBadge
                                                    status={c.status}
                                                    labelMap={
                                                        contributionStatusLabel
                                                    }
                                                />
                                            </TableCell>
                                            <TableCell className="text-xs text-ink/60">
                                                {formatDate(c.submittedAt)}
                                            </TableCell>
                                            <TableCell className="text-xs text-ink/60">
                                                {formatDate(c.verifiedAt)}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell
                                            colSpan={5}
                                            className="py-6 text-center text-sm text-ink/50"
                                        >
                                            No contributions.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </Table>
                        ),
                    },
                    {
                        label: 'Receipts',
                        value: 'receipts',
                        content: (
                            <Table
                                headers={[
                                    'Receipt #',
                                    'Type',
                                    'Amount',
                                    'Date',
                                ]}
                            >
                                {receipts.length > 0 ? (
                                    receipts.map((r) => (
                                        <TableRow key={r.id}>
                                            <TableCell className="font-mono text-xs text-brand">
                                                {r.receiptNumber}
                                            </TableCell>
                                            <TableCell className="text-xs capitalize">
                                                {r.type.replace(/_/g, ' ')}
                                            </TableCell>
                                            <TableCell>
                                                {formatCurrency(
                                                    r.amountCents / 100,
                                                )}
                                            </TableCell>
                                            <TableCell className="text-xs text-ink/60">
                                                {formatDate(
                                                    r.paidAt ?? r.createdAt,
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell
                                            colSpan={4}
                                            className="py-6 text-center text-sm text-ink/50"
                                        >
                                            No receipts.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </Table>
                        ),
                    },
                    {
                        label: 'Claims',
                        value: 'claims',
                        content: (
                            <Table
                                headers={[
                                    'Reference',
                                    'Deceased',
                                    'Relationship',
                                    'Status',
                                    'Submitted',
                                ]}
                            >
                                {claims.length > 0 ? (
                                    claims.map((c) => (
                                        <TableRow key={c.id}>
                                            <TableCell className="font-mono text-xs text-brand">
                                                {c.claimReference}
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                {c.deceasedName}
                                            </TableCell>
                                            <TableCell className="text-xs capitalize">
                                                {c.relationship}
                                            </TableCell>
                                            <TableCell>
                                                <StatusBadge
                                                    status={c.status}
                                                    labelMap={claimStatusLabel}
                                                />
                                            </TableCell>
                                            <TableCell className="text-xs text-ink/60">
                                                {formatDate(c.submittedAt)}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell
                                            colSpan={5}
                                            className="py-6 text-center text-sm text-ink/50"
                                        >
                                            No claims.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </Table>
                        ),
                    },
                    {
                        label: 'Notes',
                        value: 'notes',
                        content: (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Administrative Notes</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm whitespace-pre-line text-ink/70">
                                        {member.adminNotes || 'No notes.'}
                                    </p>
                                </CardContent>
                            </Card>
                        ),
                    },
                ]}
            />
        </AdminPage>
    );
}
