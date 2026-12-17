import { router, usePage } from '@inertiajs/react';
import { Archive, Eye, EyeOff, Save, Send } from 'lucide-react';
import React, { useState } from 'react';
import {
    AnnouncementFields,
    useAnnouncementForm,
} from '@/components/admin/announcement-form';
import type { CampaignOption } from '@/components/admin/announcement-form';
import { StatusBadge } from '@/components/snn/badge';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { ConfirmDialog } from '@/components/snn/modal';
import { AdminPage } from '@/components/snn/page';
import type { AdminAnnouncement } from '@/lib/types';
import { submitMultipart } from '@/lib/uploads';
import { announcementStatusLabel } from '@/lib/utils';
import {
    archive,
    index,
    preview,
    publish,
    unpublish,
    update,
} from '@/routes/admin/announcements';

type Props = {
    announcement: AdminAnnouncement;
    campaigns: CampaignOption[];
};

export default function EditAnnouncementPage() {
    const props = usePage<Props>().props;

    // Remount when the saved record changes, so the form starts from it.
    return <Editor key={JSON.stringify(props.announcement)} {...props} />;
}

function Editor({ announcement, campaigns }: Props) {
    const form = useAnnouncementForm(announcement);
    const [dialog, setDialog] = useState<
        'publish' | 'unpublish' | 'archive' | null
    >(null);
    const id = Number(announcement.id);
    const { status } = announcement;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        submitMultipart(form, update.url(id), { method: 'put' });
    };

    return (
        <AdminPage
            title="Edit Announcement"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Announcements', href: index.url() },
                { label: 'Edit' },
            ]}
        >
            <div className="max-w-2xl space-y-6">
                <Card>
                    <CardContent className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge
                                status={status}
                                labelMap={announcementStatusLabel}
                            />
                            <div className="ml-auto flex flex-wrap gap-2">
                                <ButtonLink
                                    href={preview.url(id)}
                                    variant="outline"
                                    size="sm"
                                    leftIcon={<Eye className="h-4 w-4" />}
                                >
                                    Preview
                                </ButtonLink>
                                {status === 'draft' && (
                                    <Button
                                        size="sm"
                                        disabled={form.isDirty}
                                        onClick={() => setDialog('publish')}
                                        leftIcon={<Send className="h-4 w-4" />}
                                    >
                                        Publish
                                    </Button>
                                )}
                                {status !== 'draft' && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setDialog('unpublish')}
                                        leftIcon={
                                            <EyeOff className="h-4 w-4" />
                                        }
                                    >
                                        {status === 'archived'
                                            ? 'Restore to draft'
                                            : 'Unpublish'}
                                    </Button>
                                )}
                                {status !== 'archived' && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setDialog('archive')}
                                        leftIcon={
                                            <Archive className="h-4 w-4" />
                                        }
                                    >
                                        Archive
                                    </Button>
                                )}
                            </div>
                        </div>
                        {form.isDirty && (
                            <p className="text-xs text-ink/60">
                                Save your changes before previewing or
                                publishing.
                            </p>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Announcement Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <AnnouncementFields
                                form={form}
                                campaigns={campaigns}
                                currentPhotoUrl={announcement.photoUrl}
                            />
                            <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                                <ButtonLink
                                    href={index.url()}
                                    variant="outline"
                                >
                                    Back
                                </ButtonLink>
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                    leftIcon={<Save className="h-4 w-4" />}
                                >
                                    Save Changes
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>

            <ConfirmDialog
                open={dialog === 'publish'}
                onClose={() => setDialog(null)}
                onConfirm={() => router.post(publish.url(id))}
                title="Publish this announcement?"
                description={
                    announcement.publishedAt
                        ? 'It will be visible on the website again. Members are not emailed a second time.'
                        : 'It will be visible on the public website and members will be emailed.'
                }
                confirmLabel="Publish"
            />
            <ConfirmDialog
                open={dialog === 'unpublish'}
                onClose={() => setDialog(null)}
                onConfirm={() => router.post(unpublish.url(id))}
                title="Move back to draft?"
                description="Only administrators will see it until it is published again."
                confirmLabel="Move to draft"
            />
            <ConfirmDialog
                open={dialog === 'archive'}
                onClose={() => setDialog(null)}
                onConfirm={() => router.post(archive.url(id))}
                title="Archive this announcement?"
                description="It will no longer be visible to members or the public."
                confirmLabel="Archive"
                danger
            />
        </AdminPage>
    );
}
