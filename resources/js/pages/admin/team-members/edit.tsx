import { router, usePage } from '@inertiajs/react';
import { Save, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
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
import { ConfirmDialog } from '@/components/snn/modal';
import { AdminPage } from '@/components/snn/page';
import type { AdminTeamMember, TeamSectionOption } from '@/lib/types';
import { submitMultipart } from '@/lib/uploads';
import { destroy, index, update } from '@/routes/admin/team-members';

type Props = { member: AdminTeamMember; sections: TeamSectionOption[] };

export default function EditTeamMemberPage() {
    const props = usePage<Props>().props;

    // Remount when the saved record changes, so the form starts from it.
    return <Editor key={JSON.stringify(props.member)} {...props} />;
}

function Editor({ member, sections }: Props) {
    const form = useTeamMemberForm(member);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        submitMultipart(form, update.url(member.slug), { method: 'put' });
    };

    return (
        <AdminPage
            title="Edit Team Member"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Team Members', href: index.url() },
                { label: member.name },
            ]}
        >
            <div className="w-full">
                <Card>
                    <CardHeader>
                        <CardTitle>{member.name}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <TeamMemberFields
                                form={form}
                                sections={sections}
                                currentPhotoUrl={member.photoUrl}
                                initials={member.initials}
                            />
                            <div className="flex justify-between gap-2 border-t border-sage/70 pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setConfirmDelete(true)}
                                    leftIcon={<Trash2 className="h-4 w-4" />}
                                >
                                    Remove
                                </Button>
                                <div className="flex gap-2">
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
                                        Save changes
                                    </Button>
                                </div>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
            <ConfirmDialog
                open={confirmDelete}
                onClose={() => setConfirmDelete(false)}
                onConfirm={() => router.delete(destroy.url(member.slug))}
                title={`Remove ${member.name}?`}
                description="They disappear from the About Us page for good. Untick “Show on the public About Us page” instead to only hide them."
                confirmLabel="Remove"
                danger
            />
        </AdminPage>
    );
}
