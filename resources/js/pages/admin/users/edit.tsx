import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Pencil } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { UserForm } from '@/components/admin/user-form';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import users from '@/routes/admin/users';
import type { AdminUser } from '@/types/admin';

interface EditUserProps {
    user: AdminUser;
    isLastSuperAdmin: boolean;
}

export default function EditUser({ user, isLastSuperAdmin }: EditUserProps) {
    return (
        <>
            <Head title={`Edit ${user.name}`} />

            <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                <AdminPageHeader
                    title="Edit administrator"
                    description={`Update ${user.name}'s account details.`}
                    icon={Pencil}
                >
                    <Button variant="outline" asChild>
                        <Link href={users.index().url}>
                            <ArrowLeft className="h-4 w-4" /> Back to
                            administrators
                        </Link>
                    </Button>
                </AdminPageHeader>

                <div className="w-full rounded-xl border bg-card p-6 shadow-sm">
                    <UserForm
                        action={users.update(user.id)}
                        isEdit
                        currentAvatar={user.avatar}
                        isLastSuperAdmin={isLastSuperAdmin}
                        defaults={{
                            name: user.name,
                            email: user.email,
                        }}
                        onCancel={() => router.visit(users.index().url)}
                    />
                </div>
            </div>
        </>
    );
}

EditUser.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Administrators', href: users.index() },
        { title: 'Edit', href: users.index() },
    ],
};
