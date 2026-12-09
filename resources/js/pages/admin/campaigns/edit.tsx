import { Save } from 'lucide-react';
import React, { useState } from 'react';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select, Textarea } from '@/components/snn/input';
import { useParams, useRouter } from '@/components/snn/navigation';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useStore } from '@/lib/store';
import { addDays } from '@/lib/utils';

export default function EditCampaignPage() {
    const params = useParams();
    const router = useRouter();
    const { data, dispatch } = useStore();
    const toast = useToast();
    const campaign = data.campaigns.find((c) => c.id === params.id);
    const [form, setForm] = useState(campaign);

    if (!campaign || !form) {
        return (
            <AdminPage title="Campaign not found">
                <Card>
                    <CardContent className="py-10 text-center">
                        <ButtonLink href="/admin/campaigns" variant="outline">
                            Back to Campaigns
                        </ButtonLink>
                    </CardContent>
                </Card>
            </AdminPage>
        );
    }

    const handleSave = () => {
        const updated = {
            ...form,
            deadline: addDays(
                form.announcementDate,
                data.settings.campaignDeadlineDays,
            ).slice(0, 10),
        };
        dispatch({ type: 'UPDATE_CAMPAIGN', campaign: updated });
        toast.success('Campaign updated');
        router.push(`/admin/campaigns/${campaign.id}`);
    };

    return (
        <AdminPage
            title="Edit Campaign"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Campaigns', href: '/admin/campaigns' },
                { label: 'Edit' },
            ]}
        >
            <div className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Edit Campaign Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input
                            label="Title"
                            value={form.title}
                            onChange={(e) =>
                                setForm({ ...form, title: e.target.value })
                            }
                        />
                        <Input
                            label="Deceased Name"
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
                            rows={4}
                            value={form.publicDescription}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    publicDescription: e.target.value,
                                })
                            }
                        />
                        <Textarea
                            label="Admin Notes"
                            rows={2}
                            value={form.adminNotes}
                            onChange={(e) =>
                                setForm({ ...form, adminNotes: e.target.value })
                            }
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Input
                                label="Announcement Date"
                                type="date"
                                value={form.announcementDate.slice(0, 10)}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        announcementDate: e.target.value,
                                    })
                                }
                            />
                            <Input
                                label="Required Amount"
                                type="number"
                                value={form.requiredAmount}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        requiredAmount: Number(e.target.value),
                                    })
                                }
                            />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Input
                                label="Expected Contributors"
                                type="number"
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
                                <option value="draft">Draft</option>
                                <option value="active">Active</option>
                                <option value="completed">Completed</option>
                                <option value="archived">Archived</option>
                            </Select>
                        </div>
                        <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                            <Button
                                variant="outline"
                                onClick={() =>
                                    router.push(
                                        `/admin/campaigns/${campaign.id}`,
                                    )
                                }
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={handleSave}
                                leftIcon={<Save className="h-4 w-4" />}
                            >
                                Save Changes
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
