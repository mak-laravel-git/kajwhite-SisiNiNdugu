import { usePage } from '@inertiajs/react';
import { Save } from 'lucide-react';
import React from 'react';
import {
    AnnouncementFields,
    useAnnouncementForm,
} from '@/components/admin/announcement-form';
import type { CampaignOption } from '@/components/admin/announcement-form';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import { submitMultipart } from '@/lib/uploads';
import { index, store } from '@/routes/admin/announcements';

export default function CreateAnnouncementPage() {
    const { campaigns } = usePage<{ campaigns: CampaignOption[] }>().props;
    const form = useAnnouncementForm();

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        submitMultipart(form, store.url());
    };

    return (
        <AdminPage
            title="Create Announcement"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Announcements', href: index.url() },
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
                            <AnnouncementFields
                                form={form}
                                campaigns={campaigns}
                            />
                            <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                                <ButtonLink
                                    href={index.url()}
                                    variant="outline"
                                >
                                    Cancel
                                </ButtonLink>
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                    leftIcon={<Save className="h-4 w-4" />}
                                >
                                    Save as Draft
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
