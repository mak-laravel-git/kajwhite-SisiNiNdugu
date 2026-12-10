import { Link } from '@inertiajs/react';
import { Mail, Plus, FileText, Clock } from 'lucide-react';
import React from 'react';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import { StatCard } from '@/components/snn/stat-card';
import { useStore } from '@/lib/store';

const cardLinkClass =
    'block h-full rounded-xl focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none';

const actions = [
    {
        href: '/admin/email-notifications/compose',
        title: 'Compose Email',
        desc: 'Send a simulated email to members',
    },
    {
        href: '/admin/email-notifications/templates',
        title: 'Email Templates',
        desc: 'Manage email templates',
    },
    {
        href: '/admin/email-notifications/history',
        title: 'Email History',
        desc: 'View sent email log',
    },
];

export default function AdminEmailPage() {
    const { data } = useStore();

    return (
        <AdminPage
            title="Email Notifications"
            description="Simulated email management"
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
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <StatCard
                    label="Emails Sent"
                    value={data.emailLogs.length.toString()}
                    icon={Mail}
                    accent="brand"
                />
                <StatCard
                    label="Templates"
                    value="11"
                    icon={FileText}
                    accent="info"
                />
                <Link
                    href="/admin/email-notifications/history"
                    className={cardLinkClass}
                >
                    <Card className="h-full transition-shadow hover:shadow-md">
                        <CardContent className="flex h-full flex-col items-center justify-center py-4 text-center">
                            <Clock className="mx-auto mb-1 h-6 w-6 text-gold" />
                            <p className="text-xs text-ink/60">View History</p>
                        </CardContent>
                    </Card>
                </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                {actions.map((a) => (
                    <Link key={a.href} href={a.href} className={cardLinkClass}>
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
                <Card>
                    <CardContent>
                        <h3 className="mb-1 font-semibold text-brand">
                            Email Settings
                        </h3>
                        <p className="text-sm text-ink/60">
                            Configure simulated SMTP
                        </p>
                        <ButtonLink
                            href="/admin/settings/email"
                            size="sm"
                            variant="outline"
                            className="mt-2"
                        >
                            Configure
                        </ButtonLink>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
