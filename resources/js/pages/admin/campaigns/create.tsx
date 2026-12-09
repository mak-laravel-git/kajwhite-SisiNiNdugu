import { Megaphone } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select, Textarea } from '@/components/snn/input';
import { useRouter } from '@/components/snn/navigation';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import type { Campaign } from '@/lib/types';
import { generateId, addDays, formatCurrency } from '@/lib/utils';

export default function CreateCampaignPage() {
    const router = useRouter();
    const { data, dispatch } = useStore();
    const { user } = useAuth();
    const toast = useToast();
    const [form, setForm] = useState({
        title: '',
        deceasedName: '',
        publicDescription: '',
        adminNotes: '',
        announcementDate: new Date().toISOString().slice(0, 10),
        requiredAmount: 20,
        expectedContributors: 37,
        visibility: 'public' as 'public' | 'members_only',
        status: 'active' as 'active' | 'draft',
        relatedClaimId: '',
    });
    const [submitting, setSubmitting] = useState(false);

    const deadline = addDays(
        form.announcementDate,
        data.settings.campaignDeadlineDays,
    );
    const expectedCollection = form.requiredAmount * form.expectedContributors;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!form.title || !form.deceasedName || !form.publicDescription) {
            toast.error('Please complete all required fields');

            return;
        }

        setSubmitting(true);
        setTimeout(() => {
            const now = new Date().toISOString();
            const campaignId = generateId('c');
            const newCampaign: Campaign = {
                id: campaignId,
                title: form.title,
                claimId: form.relatedClaimId || null,
                deceasedName: form.deceasedName,
                publicDescription: form.publicDescription,
                adminNotes: form.adminNotes,
                announcementDate: form.announcementDate,
                deadline: deadline.slice(0, 10),
                requiredAmount: form.requiredAmount,
                expectedContributors: form.expectedContributors,
                status: form.status,
                visibility: form.visibility,
                relatedAnnouncementId: null,
                createdAt: now,
            };
            dispatch({ type: 'ADD_CAMPAIGN', campaign: newCampaign });
            // Create contribution records for all eligible/probationary members
            const eligibleMembers = data.members.filter((m) =>
                ['eligible', 'probationary'].includes(m.status),
            );
            eligibleMembers.forEach((m) => {
                dispatch({
                    type: 'UPDATE_CONTRIBUTION',
                    contribution: {
                        id: generateId('ct'),
                        campaignId,
                        memberId: m.id,
                        requiredAmount: form.requiredAmount,
                        status: 'unpaid',
                        paymentReference: null,
                        submittedAt: null,
                        verifiedAt: null,
                        verifiedBy: null,
                        rejectionReason: null,
                        receiptId: null,
                    },
                });
            });
            // Notify all members about new campaign
            data.users
                .filter((u) => u.role === 'member')
                .forEach((u) => {
                    dispatch({
                        type: 'ADD_NOTIFICATION',
                        notification: {
                            id: generateId('n'),
                            userId: u.id,
                            type: 'new_campaign',
                            title: 'New Campaign Announced',
                            message: `A new bereavement campaign "${form.title}" has been announced. Contribution deadline: ${deadline.slice(0, 10)}.`,
                            read: false,
                            createdAt: now,
                            link: `/member/campaigns/${campaignId}`,
                        },
                    });
                });
            dispatch({
                type: 'ADD_ADMIN_ACTIVITY',
                activity: {
                    id: generateId('aa'),
                    adminId: user!.id,
                    adminName: user!.name,
                    action: 'Created campaign',
                    target: `${campaignId.toUpperCase()} ${form.title}`,
                    timestamp: now,
                },
            });
            setSubmitting(false);
            toast.success(
                'Campaign created',
                form.status === 'active'
                    ? 'Campaign is now live and visible to members.'
                    : 'Campaign saved as draft.',
            );
            router.push(`/admin/campaigns/${campaignId}`);
        }, 600);
    };

    return (
        <AdminPage
            title="Create Campaign"
            description="Create a new bereavement campaign"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Campaigns', href: '/admin/campaigns' },
                { label: 'Create' },
            ]}
        >
            <div className="max-w-3xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Campaign Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <Input
                                label="Campaign Title"
                                required
                                value={form.title}
                                onChange={(e) =>
                                    setForm({ ...form, title: e.target.value })
                                }
                                placeholder="e.g. Bereavement Support — Family Name"
                            />
                            <Input
                                label="Deceased Person's Name"
                                required
                                value={form.deceasedName}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        deceasedName: e.target.value,
                                    })
                                }
                            />
                            <Textarea
                                label="Public Description"
                                required
                                rows={4}
                                value={form.publicDescription}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        publicDescription: e.target.value,
                                    })
                                }
                                placeholder="Respectful public description of the loss and the campaign..."
                            />
                            <Textarea
                                label="Administrative Notes (private)"
                                rows={2}
                                value={form.adminNotes}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        adminNotes: e.target.value,
                                    })
                                }
                                placeholder="Internal notes not visible to members..."
                            />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Input
                                    label="Announcement Date"
                                    type="date"
                                    required
                                    value={form.announcementDate}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            announcementDate: e.target.value,
                                        })
                                    }
                                />
                                <Input
                                    label="Deadline (auto-calculated)"
                                    value={deadline.slice(0, 10)}
                                    disabled
                                    hint={`${data.settings.campaignDeadlineDays} days after announcement`}
                                />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Input
                                    label="Required Contribution Amount ($)"
                                    type="number"
                                    required
                                    value={form.requiredAmount}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            requiredAmount: Number(
                                                e.target.value,
                                            ),
                                        })
                                    }
                                />
                                <Input
                                    label="Expected Contributors"
                                    type="number"
                                    required
                                    value={form.expectedContributors}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            expectedContributors: Number(
                                                e.target.value,
                                            ),
                                        })
                                    }
                                />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Select
                                    label="Visibility"
                                    value={form.visibility}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            visibility: e.target.value as any,
                                        })
                                    }
                                >
                                    <option value="public">Public</option>
                                    <option value="members_only">
                                        Members Only
                                    </option>
                                </Select>
                                <Select
                                    label="Status"
                                    value={form.status}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            status: e.target.value as any,
                                        })
                                    }
                                >
                                    <option value="active">
                                        Publish Immediately
                                    </option>
                                    <option value="draft">Save as Draft</option>
                                </Select>
                            </div>
                            <div className="rounded-md bg-sage/40 p-4">
                                <p className="mb-1 text-xs text-ink/60">
                                    Collection Preview
                                </p>
                                <p className="text-lg font-bold text-brand">
                                    {formatCurrency(expectedCollection)}
                                </p>
                                <p className="text-xs text-ink/60">
                                    {form.expectedContributors} contributors ×{' '}
                                    {formatCurrency(form.requiredAmount)}
                                </p>
                                <p className="mt-2 text-xs text-ink/50">
                                    Administrative fee:{' '}
                                    {formatCurrency(
                                        form.expectedContributors *
                                            data.settings
                                                .administrativeFeePerContribution,
                                    )}{' '}
                                    ({form.expectedContributors} × $1, paid by
                                    recipient)
                                </p>
                            </div>
                            <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        router.push('/admin/campaigns')
                                    }
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={submitting}
                                    leftIcon={<Megaphone className="h-4 w-4" />}
                                >
                                    {submitting
                                        ? 'Creating...'
                                        : 'Create Campaign'}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
