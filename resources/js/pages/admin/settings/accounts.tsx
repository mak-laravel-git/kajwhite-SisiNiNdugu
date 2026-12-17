import { usePage } from '@inertiajs/react';
import { ShieldCheck, Info, Users } from 'lucide-react';
import React from 'react';
import { Badge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import { index as users } from '@/routes/admin/users';

export default function AdminAccountsPage() {
    const { admins } = usePage<{
        admins: {
            id: number;
            name: string;
            email: string;
            roles: string[];
        }[];
    }>().props;

    return (
        <AdminPage
            title="Admin Accounts"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Settings', href: '/admin/settings' },
                { label: 'Accounts' },
            ]}
            actions={
                <ButtonLink href={users.url()}>
                    <Users className="h-4 w-4" />
                    Manage Users
                </ButtonLink>
            }
        >
            <div className="max-w-2xl space-y-4">
                <Card className="bg-sage/40">
                    <CardContent>
                        <div className="flex items-start gap-2">
                            <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
                            <p className="text-xs text-ink/70">
                                Each administrator signs in with their own
                                account. Add, edit or remove accounts from the
                                Users page.
                            </p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>
                            Administrator Accounts ({admins.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {admins.map((admin) => (
                            <div
                                key={admin.id}
                                className="flex items-center gap-3 rounded-md border border-sage/70 p-3"
                            >
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand font-semibold text-white">
                                    <ShieldCheck className="h-5 w-5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold text-brand">
                                        {admin.name}
                                    </p>
                                    <p className="text-xs break-all text-ink/60">
                                        {admin.email}
                                    </p>
                                </div>
                                {admin.roles.map((role) => (
                                    <Badge key={role}>
                                        {role === 'super-admin'
                                            ? 'Super admin'
                                            : 'Admin'}
                                    </Badge>
                                ))}
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
