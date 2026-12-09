import { Save } from 'lucide-react';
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
import type { Announcement } from '@/lib/types';
import { generateId } from '@/lib/utils';

export default function CreateAnnouncementPage() {
    const router = useRouter();
    const { user } = useAuth();
    const { data, dispatch } = useStore();
    const toast = useToast();
    const [form, setForm] = useState({
        title: '',
        deceasedName: '',
        dateOfDeath: '',
        description: '',
        publicationDate: new Date().toISOString().slice(0, 10),
        status: 'published' as 'published' | 'draft',
    });
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!form.title || !form.deceasedName || !form.description) {
            toast.error('Please complete all required fields');

            return;
        }

        setSubmitting(true);
        setTimeout(() => {
            const now = new Date().toISOString();
            const newAnn: Announcement = {
                id: generateId('a'),
                title: form.title,
                deceasedName: form.deceasedName,
                dateOfDeath: form.dateOfDeath || null,
                description: form.description,
                relatedCampaignId: null,
                publicationDate: form.publicationDate,
                status: form.status,
            };
            dispatch({ type: 'ADD_ANNOUNCEMENT', announcement: newAnn });

            if (form.status === 'published') {
                data.users
                    .filter((u) => u.role === 'member')
                    .forEach((u) => {
                        dispatch({
                            type: 'ADD_NOTIFICATION',
                            notification: {
                                id: generateId('n'),
                                userId: u.id,
                                type: 'new_announcement',
                                title: 'New Announcement',
                                message: `A new announcement has been published: ${form.title}`,
                                read: false,
                                createdAt: now,
                                link: `/member/announcements/${newAnn.id}`,
                            },
                        });
                    });
                dispatch({
                    type: 'ADD_ADMIN_ACTIVITY',
                    activity: {
                        id: generateId('aa'),
                        adminId: user!.id,
                        adminName: user!.name,
                        action: 'Published announcement',
                        target: form.title,
                        timestamp: now,
                    },
                });
            }

            setSubmitting(false);
            toast.success(
                'Announcement created',
                form.status === 'published'
                    ? 'Announcement is now live.'
                    : 'Saved as draft.',
            );
            router.push('/admin/announcements');
        }, 500);
    };

    return (
        <AdminPage
            title="Create Announcement"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Announcements', href: '/admin/announcements' },
                { label: 'Create' },
            ]}
        >
            <div className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Announcement Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <Input
                                label="Title"
                                required
                                value={form.title}
                                onChange={(e) =>
                                    setForm({ ...form, title: e.target.value })
                                }
                                placeholder="e.g. In Loving Memory — Name"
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
                            <Input
                                label="Date of Death (optional)"
                                type="date"
                                value={form.dateOfDeath}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        dateOfDeath: e.target.value,
                                    })
                                }
                            />
                            <Textarea
                                label="Description"
                                required
                                rows={5}
                                value={form.description}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        description: e.target.value,
                                    })
                                }
                                placeholder="Respectful announcement text..."
                            />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Input
                                    label="Publication Date"
                                    type="date"
                                    value={form.publicationDate}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            publicationDate: e.target.value,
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
                                    <option value="published">
                                        Publish Immediately
                                    </option>
                                    <option value="draft">Save as Draft</option>
                                </Select>
                            </div>
                            <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        router.push('/admin/announcements')
                                    }
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={submitting}
                                    leftIcon={<Save className="h-4 w-4" />}
                                >
                                    {submitting
                                        ? 'Creating...'
                                        : 'Create Announcement'}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
