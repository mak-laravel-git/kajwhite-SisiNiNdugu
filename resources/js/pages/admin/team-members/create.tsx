import { usePage } from '@inertiajs/react';
import { Save } from 'lucide-react';
import React from 'react';
import {
    TeamMemberFields,
    useTeamMemberForm,
} from '@/components/admin/team-member-form';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import type { TeamSectionOption } from '@/lib/types';
import { submitMultipart } from '@/lib/uploads';
import { index, store } from '@/routes/admin/team-members';

export default function CreateTeamMemberPage() {
    const { sections } = usePage<{ sections: TeamSectionOption[] }>().props;
    const form = useTeamMemberForm();

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        submitMultipart(form, store.url());
    };

    return (
        <AdminPage
            title="Add Team Member"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Team Members', href: index.url() },
                { label: 'Add' },
            ]}
        >
            <div className="w-full">
                <Card>
                    <CardHeader>
                        <CardTitle>Team Member Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <TeamMemberFields form={form} sections={sections} />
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
                                    Save
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
