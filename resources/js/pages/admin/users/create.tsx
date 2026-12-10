import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, UserPlus } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { UserForm } from '@/components/admin/user-form';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import users from '@/routes/admin/users';

export default function CreateUser() {
    return (
        <>
            <Head title="Create administrator" />

            <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                <AdminPageHeader
                    title="Create administrator"
                    description="Add a new admin account. The admin role is assigned automatically."
                    icon={UserPlus}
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
                        action={users.store()}
                        onCancel={() => router.visit(users.index().url)}
                    />
                </div>
            </div>
        </>
    );
}

CreateUser.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Administrators', href: users.index() },
        { title: 'Create', href: users.create() },
    ],
};
