import { router, usePage } from '@inertiajs/react';
import { CheckCircle2, XCircle, MessageSquare, ArrowLeft } from 'lucide-react';
import React, { useState } from 'react';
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
import { formatDate, membershipStatusLabel } from '@/lib/utils';

type Props = { member: Member; nextMembershipNumber: number };

export default function ApplicationDetailPage() {
    const { member, nextMembershipNumber } = usePage<Props>().props;
    const [action, setAction] = useState<
        'approve' | 'reject' | 'request' | null
    >(null);
    const [notes, setNotes] = useState('');
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [processing, setProcessing] = useState(false);

    const baseUrl = `/admin/applications/${member.id}`;

    const submit = (path: string, onDone?: () => void) => {
        router.post(
            `${baseUrl}/${path}`,
            { notes },
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
                onSuccess: () => {
                    setConfirmOpen(false);
                    setAction(null);
                    setNotes('');
                    onDone?.();
                },
            },
        );
    };

    const handleApprove = () => submit('approve');
    const handleReject = () => submit('reject');
    const handleRequestInfo = () => submit('request-info');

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
                            <StatusBadge
                                status={member.status}
                                labelMap={membershipStatusLabel}
                            />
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
                        <CardHeader>
                            <CardTitle>Joining Fee Status</CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm text-ink/50">
                            No joining fee record yet.
                        </CardContent>
                    </Card>
                </div>

                {/* Action panel */}
                <div className="space-y-4">
                    {member.status === 'pending_approval' && (
                        <Card className="border-l-4 border-l-gold">
                            <CardHeader>
                                <CardTitle>Review Application</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="flex flex-col gap-2">
                                    <Button
                                        onClick={() => setAction('approve')}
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
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {action === 'approve' && (
                                    <div className="rounded-md border border-success/20 bg-success-soft p-3 text-xs text-success">
                                        Approving will assign the next
                                        sequential membership number (#
                                        {nextMembershipNumber}) and start the
                                        90-day probationary period.
                                    </div>
                                )}
                                <Textarea
                                    label={
                                        action === 'reject'
                                            ? 'Rejection reason'
                                            : action === 'request'
                                              ? 'Information requested'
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
                                            disabled={processing}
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
