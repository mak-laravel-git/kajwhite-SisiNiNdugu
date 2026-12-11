import { router, usePage } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, MessageSquare, XCircle } from 'lucide-react';
import { useState } from 'react';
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
import type { Member } from '@/lib/types';
import {
    formatCurrency,
    formatDate,
    joiningFeeStatusLabel,
    membershipStatusLabel,
} from '@/lib/utils';

type JoiningFeeProp = {
    id: string;
    status: string;
    amountCents: number;
    rejectionReason: string | null;
    verifiedAt: string | null;
    submission: {
        id: string;
        paidAt: string | null;
        reference: string | null;
        originalName: string | null;
        submittedAt: string | null;
    } | null;
} | null;

type Props = {
    member: Member;
    nextMembershipNumber: number;
    joiningFee: JoiningFeeProp;
    canApprove: boolean;
    snnPolicy?: {
        probationDays: number;
        reapplicationWaitDays: number;
        campaignDeadlineDays: number;
    };
};

export default function ApplicationDetailPage() {
    const {
        member,
        nextMembershipNumber,
        joiningFee,
        canApprove,
        snnPolicy,
    } = usePage<Props>().props;
    const probationDays = snnPolicy?.probationDays ?? 90;
    const [action, setAction] = useState<
        'approve' | 'reject' | 'request' | 'reject-fee' | null
    >(null);
    const [notes, setNotes] = useState('');
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [processing, setProcessing] = useState(false);

    const baseUrl = `/admin/applications/${member.id}`;
    const isPending =
        (member.membershipStatus ?? member.status) === 'pending_approval';

    const submit = (
        path: string,
        payload: Record<string, string> = { notes },
        onDone?: () => void,
    ) => {
        router.post(`${baseUrl}/${path}`, payload, {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: () => {
                setConfirmOpen(false);
                setAction(null);
                setNotes('');
                onDone?.();
            },
        });
    };

    const handleApprove = () => submit('approve');
    const handleReject = () => submit('reject');
    const handleRequestInfo = () => submit('request-info');
    const handleVerifyFee = () => submit('verify-fee', {});
    const handleRejectFee = () => submit('reject-fee', { reason: notes });

    return (
        <AdminPage
            title={`Application — ${member.fullName}`}
            description={`Submitted ${formatDate(member.appliedAt)}`}
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Applications', href: '/admin/applications' },
                { label: member.fullName },
            ]}
            actions={
                <ButtonLink
                    href="/admin/applications"
                    variant="outline"
                    size="sm"
                    leftIcon={<ArrowLeft className="h-4 w-4" />}
                >
                    Back
                </ButtonLink>
            }
        >
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Personal Information</CardTitle>
                            <div className="flex flex-wrap items-center gap-2">
                                <StatusBadge
                                    status={
                                        member.membershipStatus ?? member.status
                                    }
                                    labelMap={membershipStatusLabel}
                                />
                                {member.eligibilityStatus &&
                                    member.eligibilityStatus !== 'none' && (
                                        <StatusBadge
                                            status={member.eligibilityStatus}
                                            labelMap={membershipStatusLabel}
                                        />
                                    )}
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <p className="text-xs text-ink/50">
                                        Full Name
                                    </p>
                                    <p className="font-medium">
                                        {member.fullName}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-ink/50">Email</p>
                                    <p className="font-medium">
                                        {member.email}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-ink/50">Phone</p>
                                    <p className="font-medium">
                                        {member.phone}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-ink/50">
                                        Location
                                    </p>
                                    <p className="font-medium">
                                        {member.city}, {member.state},{' '}
                                        {member.country}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-ink/50">
                                        Applied
                                    </p>
                                    <p className="font-medium">
                                        {formatDate(member.appliedAt)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-ink/50">
                                        Membership #
                                    </p>
                                    <p className="font-medium">
                                        {member.membershipNumber ??
                                            'Not yet assigned'}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Next of Kin</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-3 text-sm sm:grid-cols-3">
                            <div>
                                <p className="text-xs text-ink/50">Name</p>
                                <p className="font-medium">
                                    {member.nextOfKin.name}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-ink/50">
                                    Relationship
                                </p>
                                <p className="font-medium">
                                    {member.nextOfKin.relationship}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-ink/50">Contact</p>
                                <p className="font-medium">
                                    {member.nextOfKin.contactNumber}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Family Information</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {member.family.length > 0 ? (
                                <ul className="grid gap-2 text-sm sm:grid-cols-2">
                                    {member.family.map((f) => (
                                        <li
                                            key={f.id}
                                            className="flex items-center gap-2 rounded-md bg-sage/40 p-2"
                                        >
                                            <span className="text-xs font-medium text-gold-dark capitalize">
                                                {f.relationship}:
                                            </span>
                                            <span className="text-ink">
                                                {f.name}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-ink/50">
                                    No family members provided.
                                </p>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Joining Fee</CardTitle>
                            {joiningFee && (
                                <StatusBadge
                                    status={joiningFee.status}
                                    labelMap={joiningFeeStatusLabel}
                                />
                            )}
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            {!joiningFee ? (
                                <p className="text-ink/50">
                                    No joining fee record yet.
                                </p>
                            ) : (
                                <>
                                    <p>
                                        Amount:{' '}
                                        <span className="font-medium">
                                            {formatCurrency(
                                                joiningFee.amountCents / 100,
                                            )}
                                        </span>
                                    </p>
                                    {joiningFee.submission && (
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <div>
                                                <p className="text-xs text-ink/50">
                                                    Paid at
                                                </p>
                                                <p className="font-medium">
                                                    {joiningFee.submission
                                                        .paidAt
                                                        ? formatDate(
                                                              joiningFee
                                                                  .submission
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
                                                    {joiningFee.submission
                                                        .reference ?? '—'}
                                                </p>
                                            </div>
                                            {joiningFee.submission
                                                .originalName && (
                                                <div className="sm:col-span-2">
                                                    <ButtonLink
                                                        href={`${baseUrl}/joining-fee-proof/${joiningFee.submission.id}`}
                                                        variant="outline"
                                                        size="sm"
                                                        external
                                                    >
                                                        Download proof (
                                                        {
                                                            joiningFee
                                                                .submission
                                                                .originalName
                                                        }
                                                        )
                                                    </ButtonLink>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                    {joiningFee.rejectionReason && (
                                        <p className="text-destructive">
                                            {joiningFee.rejectionReason}
                                        </p>
                                    )}
                                    {isPending &&
                                        joiningFee.status === 'submitted' && (
                                            <div className="flex flex-wrap gap-2 pt-2">
                                                <Button
                                                    size="sm"
                                                    onClick={handleVerifyFee}
                                                    disabled={processing}
                                                    leftIcon={
                                                        <CheckCircle2 className="h-4 w-4" />
                                                    }
                                                >
                                                    Verify fee
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="danger"
                                                    onClick={() =>
                                                        setAction('reject-fee')
                                                    }
                                                    leftIcon={
                                                        <XCircle className="h-4 w-4" />
                                                    }
                                                >
                                                    Reject fee
                                                </Button>
                                            </div>
                                        )}
                                </>
                            )}
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-4">
                    {isPending && (
                        <Card className="border-l-4 border-l-gold">
                            <CardHeader>
                                <CardTitle>Review Application</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {!canApprove && (
                                    <p className="text-xs text-ink/60">
                                        Verify the joining fee before approving
                                        this application.
                                    </p>
                                )}
                                <div className="flex flex-col gap-2">
                                    <Button
                                        onClick={() => setAction('approve')}
                                        disabled={!canApprove}
                                        leftIcon={
                                            <CheckCircle2 className="h-4 w-4" />
                                        }
                                    >
                                        Approve Application
                                    </Button>
                                    <Button
                                        onClick={() => setAction('reject')}
                                        variant="danger"
                                        leftIcon={
                                            <XCircle className="h-4 w-4" />
                                        }
                                    >
                                        Reject Application
                                    </Button>
                                    <Button
                                        onClick={() => setAction('request')}
                                        variant="outline"
                                        leftIcon={
                                            <MessageSquare className="h-4 w-4" />
                                        }
                                    >
                                        Request Info
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {action && (
                        <Card>
                            <CardHeader>
                                <CardTitle>
                                    {action === 'approve' &&
                                        'Approve Application'}
                                    {action === 'reject' &&
                                        'Reject Application'}
                                    {action === 'request' &&
                                        'Request Information'}
                                    {action === 'reject-fee' &&
                                        'Reject Joining Fee'}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {action === 'approve' && (
                                    <div className="rounded-md border border-success/20 bg-success-soft p-3 text-xs text-success">
                                        Approving will assign membership number
                                        #{nextMembershipNumber} and start the{' '}
                                        {probationDays}-day probation from the
                                        verified payment date.
                                    </div>
                                )}
                                <Textarea
                                    label={
                                        action === 'reject'
                                            ? 'Rejection reason'
                                            : action === 'request'
                                              ? 'Information requested'
                                              : action === 'reject-fee'
                                                ? 'Fee rejection reason'
                                                : 'Admin notes (optional)'
                                    }
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    rows={4}
                                    placeholder={
                                        action === 'reject'
                                            ? 'Reason for rejection...'
                                            : action === 'request'
                                              ? 'What information do you need from the applicant?'
                                              : action === 'reject-fee'
                                                ? 'Why is this payment confirmation rejected?'
                                                : 'Internal notes...'
                                    }
                                />
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                            setAction(null);
                                            setNotes('');
                                        }}
                                    >
                                        Cancel
                                    </Button>
                                    {action === 'approve' && (
                                        <Button
                                            size="sm"
                                            onClick={() => setConfirmOpen(true)}
                                            disabled={processing || !canApprove}
                                        >
                                            Confirm Approval
                                        </Button>
                                    )}
                                    {action === 'reject' && (
                                        <Button
                                            variant="danger"
                                            size="sm"
                                            onClick={() => setConfirmOpen(true)}
                                        >
                                            Confirm Rejection
                                        </Button>
                                    )}
                                    {action === 'request' && (
                                        <Button
                                            size="sm"
                                            onClick={handleRequestInfo}
                                            disabled={
                                                processing || !notes.trim()
                                            }
                                        >
                                            Send Request
                                        </Button>
                                    )}
                                    {action === 'reject-fee' && (
                                        <Button
                                            variant="danger"
                                            size="sm"
                                            onClick={handleRejectFee}
                                            disabled={
                                                processing || !notes.trim()
                                            }
                                        >
                                            Reject fee
                                        </Button>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {member.adminNotes && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Admin Notes</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm whitespace-pre-line text-ink/70">
                                    {member.adminNotes}
                                </p>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>

            <ConfirmDialog
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={action === 'approve' ? handleApprove : handleReject}
                title={
                    action === 'approve'
                        ? 'Approve this application?'
                        : 'Reject this application?'
                }
                description={
                    action === 'approve'
                        ? `${member.fullName} will become member #${nextMembershipNumber} on probationary status. They will be notified.`
                        : `${member.fullName}'s application will be rejected. They will be notified with the reason provided.`
                }
                confirmLabel={action === 'approve' ? 'Approve' : 'Reject'}
                danger={action === 'reject'}
            />
        </AdminPage>
    );
}
