import { CheckCircle2, XCircle, MessageSquare, Megaphone } from 'lucide-react';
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
import { useParams, useRouter } from '@/components/snn/navigation';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import type { Claim, Campaign } from '@/lib/types';
import { formatDate, claimStatusLabel, generateId, addDays } from '@/lib/utils';

export default function AdminClaimDetailPage() {
    const params = useParams();
    const router = useRouter();
    const { user } = useAuth();
    const { data, dispatch } = useStore();
    const toast = useToast();
    const claim = data.claims.find((c) => c.id === params.id);
    const [action, setAction] = useState<
        'approve' | 'reject' | 'request' | 'create_campaign' | null
    >(null);
    const [notes, setNotes] = useState('');
    const [confirmOpen, setConfirmOpen] = useState(false);

    if (!claim) {
        return (
            <AdminPage title="Claim not found">
                <Card>
                    <CardContent className="py-10 text-center">
                        <ButtonLink href="/admin/claims" variant="outline">
                            Back
                        </ButtonLink>
                    </CardContent>
                </Card>
            </AdminPage>
        );
    }

    const member = data.members.find((m) => m.id === claim.memberId);
    const campaign = claim.relatedCampaignId
        ? data.campaigns.find((c) => c.id === claim.relatedCampaignId)
        : null;

    const updateClaim = (updates: Partial<Claim>, eventDesc: string) => {
        const now = new Date().toISOString();
        dispatch({
            type: 'UPDATE_CLAIM',
            claim: {
                ...claim,
                ...updates,
                timeline: [
                    ...claim.timeline,
                    { date: now, event: eventDesc, actor: user!.name },
                ],
            },
        });
        dispatch({
            type: 'ADD_NOTIFICATION',
            notification: {
                id: generateId('n'),
                userId: member!.userId,
                type: 'claim_status_update',
                title: 'Claim Status Updated',
                message: `Your claim ${claim.claimReference} status: ${eventDesc}`,
                read: false,
                createdAt: now,
                link: `/member/claims/${claim.id}`,
            },
        });
        dispatch({
            type: 'ADD_ADMIN_ACTIVITY',
            activity: {
                id: generateId('aa'),
                adminId: user!.id,
                adminName: user!.name,
                action: eventDesc,
                target: claim.claimReference,
                timestamp: now,
            },
        });
    };

    const handleApprove = () => {
        updateClaim(
            { status: 'approved', adminNotes: notes || claim.adminNotes },
            'Claim approved by administrator',
        );
        toast.success('Claim approved');
        setConfirmOpen(false);
        setAction(null);
        setNotes('');
    };

    const handleReject = () => {
        updateClaim(
            { status: 'rejected', adminNotes: notes || 'Claim rejected.' },
            'Claim rejected by administrator',
        );
        toast.info('Claim rejected');
        setConfirmOpen(false);
        setAction(null);
        setNotes('');
    };

    const handleCreateCampaign = () => {
        const now = new Date().toISOString();
        const campaignId = generateId('c');
        const announcementDate = now.slice(0, 10);
        const newCampaign: Campaign = {
            id: campaignId,
            title: `Bereavement Support — ${claim.deceasedName.split(' ').slice(-1)[0]} Family`,
            claimId: claim.id,
            deceasedName: claim.deceasedName,
            publicDescription: `It is with deep sorrow that we announce the passing of ${claim.deceasedName}, ${claim.relationship} of our member ${member?.fullName}. The SNN community stands with the family during this difficult time.`,
            adminNotes: `Auto-created from claim ${claim.claimReference}`,
            announcementDate,
            deadline: addDays(
                announcementDate,
                data.settings.campaignDeadlineDays,
            ).slice(0, 10),
            requiredAmount: data.settings.joiningFee,
            expectedContributors: data.members.filter((m) =>
                ['eligible', 'probationary'].includes(m.status),
            ).length,
            status: 'active',
            visibility: 'public',
            relatedAnnouncementId: null,
            createdAt: now,
        };
        dispatch({ type: 'ADD_CAMPAIGN', campaign: newCampaign });
        updateClaim(
            {
                status: 'campaign_created',
                relatedCampaignId: campaignId,
                adminNotes: notes || claim.adminNotes,
            },
            `Campaign ${campaignId.toUpperCase()} created from claim`,
        );
        toast.success(
            'Campaign created',
            `Campaign ${newCampaign.title} is now active.`,
        );
        setConfirmOpen(false);
        setAction(null);
        setNotes('');
        router.push(`/admin/campaigns/${campaignId}`);
    };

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
                            <div className="flex justify-between">
                                <span className="text-ink/60">Member</span>
                                <ButtonLink
                                    href={`/admin/members/${member?.id}`}
                                    variant="ghost"
                                    size="sm"
                                    className="h-auto p-0"
                                >
                                    {member?.fullName}
                                </ButtonLink>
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
                            <CardTitle>Status Timeline</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ol className="space-y-3">
                                {claim.timeline.map((t, i) => (
                                    <li
                                        key={i}
                                        className="flex items-start gap-3 text-sm"
                                    >
                                        <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-brand/10 text-[10px] text-brand">
                                            {i + 1}
                                        </div>
                                        <div>
                                            <p className="font-medium text-ink">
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
                    {!['approved', 'rejected', 'campaign_created'].includes(
                        claim.status,
                    ) && (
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

                    {claim.status === 'approved' &&
                        !claim.relatedCampaignId && (
                            <Card className="border-l-4 border-l-success">
                                <CardHeader>
                                    <CardTitle>Create Campaign</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="mb-3 text-xs text-ink/60">
                                        This claim is approved but has no
                                        campaign. Create one now:
                                    </p>
                                    <Button
                                        className="w-full"
                                        onClick={() =>
                                            setAction('create_campaign')
                                        }
                                        leftIcon={
                                            <Megaphone className="h-4 w-4" />
                                        }
                                    >
                                        Create Campaign
                                    </Button>
                                </CardContent>
                            </Card>
                        )}

                    {campaign && (
                        <Card className="border-l-4 border-l-success">
                            <CardContent>
                                <p className="text-xs text-ink/60">
                                    Related campaign
                                </p>
                                <ButtonLink
                                    href={`/admin/campaigns/${campaign.id}`}
                                    className="mt-1 h-auto max-w-full text-left whitespace-normal"
                                >
                                    {campaign.title}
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
                                            ? 'Rejection reason'
                                            : action === 'request'
                                              ? 'Info requested'
                                              : 'Notes (optional)'
                                    }
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    rows={3}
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
                                    <Button
                                        size="sm"
                                        variant={
                                            action === 'reject'
                                                ? 'danger'
                                                : 'primary'
                                        }
                                        onClick={() => setConfirmOpen(true)}
                                    >
                                        Confirm
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    )}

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

            <ConfirmDialog
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={() => {
                    if (action === 'approve') {
                        handleApprove();
                    } else if (action === 'reject') {
                        handleReject();
                    } else if (action === 'create_campaign') {
                        handleCreateCampaign();
                    }
                }}
                title={
                    action === 'approve'
                        ? 'Approve this claim?'
                        : action === 'reject'
                          ? 'Reject this claim?'
                          : 'Create a campaign from this claim?'
                }
                description={
                    action === 'approve'
                        ? 'The member will be notified.'
                        : action === 'reject'
                          ? 'The member will be notified with the reason.'
                          : 'A new active campaign will be created and members notified.'
                }
                confirmLabel="Confirm"
                danger={action === 'reject'}
            />
        </AdminPage>
    );
}
