import { ShieldCheck, Info } from 'lucide-react';
import React from 'react';
import { StatusBadge } from '@/components/snn/badge';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import { useStore } from '@/lib/store';

export default function AdminAccountsPage() {
    const { data } = useStore();
    const admins = data.users.filter((u) => u.role === 'admin');

    return (
        <AdminPage
            title="Admin Accounts"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Settings', href: '/admin/settings' },
                { label: 'Accounts' },
            ]}
        >
            <div className="max-w-2xl space-y-4">
                <Card className="bg-sage/40">
                    <CardContent>
                        <div className="flex items-start gap-2">
                            <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
                            <p className="text-xs text-ink/70">
                                SNN has two administrators with identical
                                permissions but separate account identities.
                                Administrative volunteer access is optional and
                                not enabled in this prototype.
                            </p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Administrator Accounts</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {admins.map((a) => (
                            <div
                                key={a.id}
                                className="flex items-center gap-3 rounded-md border border-sage/70 p-3"
                            >
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand font-semibold text-white">
                                    <ShieldCheck className="h-5 w-5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold text-brand">
                                        {a.name}
                                    </p>
                                    <p className="text-xs text-ink/60">
                                        {a.email}
                                    </p>
                                </div>
                                <StatusBadge
                                    status="approved"
                                    labelMap={{ approved: 'Active' }}
                                />
                            </div>
                        ))}
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Permissions</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="mb-3 text-sm text-ink/70">
                            Both administrators have identical permissions:
                        </p>
                        <ul className="grid gap-2 text-sm sm:grid-cols-2">
                            {[
                                'Approve/reject applications',
                                'Verify/reject payments',
                                'Create/edit campaigns',
                                'Manage members',
                                'Record distributions',
                                'Publish announcements',
                                'Moderate testimonials',
                                'View all reports',
                                'Configure settings',
                                'Import data',
                                'Send emails (simulated)',
                                'Edit website content',
                            ].map((p, i) => (
                                <li
                                    key={i}
                                    className="flex items-center gap-2 text-xs"
                                >
                                    <ShieldCheck className="h-3.5 w-3.5 text-success" />{' '}
                                    {p}
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
