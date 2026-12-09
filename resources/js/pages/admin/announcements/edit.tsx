import { Save, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select, Textarea } from '@/components/snn/input';
import { ConfirmDialog } from '@/components/snn/modal';
import { useParams, useRouter } from '@/components/snn/navigation';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useStore } from '@/lib/store';

export default function EditAnnouncementPage() {
    const params = useParams();
    const router = useRouter();
    const { data, dispatch } = useStore();
    const toast = useToast();
    const ann = data.announcements.find((a) => a.id === params.id);
    const [form, setForm] = useState(ann);
    const [deleteOpen, setDeleteOpen] = useState(false);

    if (!ann || !form) {
        return (
            <AdminPage title="Not found">
                <Card>
                    <CardContent className="py-10 text-center">
                        <ButtonLink
                            href="/admin/announcements"
                            variant="outline"
                        >
                            Back
                        </ButtonLink>
                    </CardContent>
                </Card>
            </AdminPage>
        );
    }

    const handleSave = () => {
        dispatch({ type: 'UPDATE_ANNOUNCEMENT', announcement: form });
        toast.success('Announcement updated');
        router.push('/admin/announcements');
    };

    const handleDelete = () => {
        // Archive instead of delete
        dispatch({
            type: 'UPDATE_ANNOUNCEMENT',
            announcement: { ...form, status: 'archived' },
        });
        toast.info('Announcement archived');
        router.push('/admin/announcements');
    };

    return (
        <AdminPage
            title="Edit Announcement"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Announcements', href: '/admin/announcements' },
                { label: 'Edit' },
            ]}
            actions={
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteOpen(true)}
                    leftIcon={<Trash2 className="h-4 w-4" />}
                    className="text-error"
                >
                    Archive
                </Button>
            }
        >
            <div className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Announcement Details</CardTitle>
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
                        <Input
                            label="Date of Death"
                            type="date"
                            value={form.dateOfDeath ?? ''}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    dateOfDeath: e.target.value,
                                })
                            }
                        />
                        <Textarea
                            label="Description"
                            rows={5}
                            value={form.description}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    description: e.target.value,
                                })
                            }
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
                                <option value="draft">Draft</option>
                                <option value="published">Published</option>
                                <option value="archived">Archived</option>
                            </Select>
                        </div>
                        <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                            <Button
                                variant="outline"
                                onClick={() =>
                                    router.push('/admin/announcements')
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
            <ConfirmDialog
                open={deleteOpen}
                onClose={() => setDeleteOpen(false)}
                onConfirm={handleDelete}
                title="Archive this announcement?"
                description="The announcement will be archived and no longer visible to members or the public."
                confirmLabel="Archive"
                danger
            />
        </AdminPage>
    );
}
