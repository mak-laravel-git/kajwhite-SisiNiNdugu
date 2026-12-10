import { Link } from '@inertiajs/react';
import {
    Globe,
    Users,
    Megaphone,
    CreditCard,
    Mail,
    ShieldCheck,
    UserCog,
} from 'lucide-react';
import React from 'react';
import { Card, CardContent } from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';

export default function AdminSettingsPage() {
    const sections = [
        {
            label: 'General',
            desc: 'Organization name, contact, timezone',
            href: '/admin/settings/general',
            icon: Globe,
        },
        {
            label: 'Membership',
            desc: 'Joining fee, probation, reapplication',
            href: '/admin/settings/membership',
            icon: Users,
        },
        {
            label: 'Campaigns',
            desc: 'Deadlines, contribution rules, fees',
            href: '/admin/settings/campaigns',
            icon: Megaphone,
        },
        {
            label: 'Payment',
            desc: 'Zelle details, verification settings',
            href: '/admin/settings/payment',
            icon: CreditCard,
        },
        {
            label: 'Email',
            desc: 'Simulated SMTP configuration',
            href: '/admin/settings/email',
            icon: Mail,
        },
        {
            label: 'Privacy',
            desc: 'Data visibility and retention',
            href: '/admin/settings/privacy',
            icon: ShieldCheck,
        },
        {
            label: 'Admin Accounts',
            desc: 'Manage administrator accounts',
            href: '/admin/settings/accounts',
            icon: UserCog,
        },
    ];

    return (
        <AdminPage
            title="Settings"
            description="Configure SNN prototype settings"
        >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {sections.map((s) => (
                    <Link
                        key={s.href}
                        href={s.href}
                        className="block h-full rounded-xl focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
                    >
                        <Card className="h-full transition-shadow hover:shadow-md">
                            <CardContent>
                                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-brand/10 text-brand">
                                    <s.icon className="h-5 w-5" />
                                </div>
                                <h3 className="mb-1 text-sm font-semibold text-brand">
                                    {s.label}
                                </h3>
                                <p className="text-xs text-ink/60">{s.desc}</p>
                            </CardContent>
                        </Card>
                    </Link>
                ))}
            </div>
        </AdminPage>
    );
}
