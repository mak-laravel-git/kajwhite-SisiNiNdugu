import { Link } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import React from 'react';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';

const actions = [
    {
        href: '/admin/email-notifications/compose',
        title: 'Compose Email',
        desc: 'Write an email to a group of members',
    },
    {
        href: '/admin/settings/email',
        title: 'Email Settings',
        desc: 'SMTP account and test email',
    },
];

export default function AdminEmailPage() {
    return (
        <AdminPage
            title="Email Notifications"
            description="Emails sent to members and visitors"
            actions={
                <ButtonLink
                    href="/admin/email-notifications/compose"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                >
                    Compose Email
                </ButtonLink>
            }
        >
            <div className="grid gap-4 sm:grid-cols-2">
                {actions.map((a) => (
                    <Link
                        key={a.href}
                        href={a.href}
                        className="block h-full rounded-xl focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
                    >
                        <Card className="h-full transition-shadow hover:shadow-md">
                            <CardContent>
                                <h3 className="mb-1 font-semibold text-brand">
                                    {a.title}
                                </h3>
                                <p className="text-sm text-ink/60">{a.desc}</p>
                            </CardContent>
                        </Card>
                    </Link>
                ))}
            </div>
        </AdminPage>
    );
}
