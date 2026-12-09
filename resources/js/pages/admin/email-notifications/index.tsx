import { Mail, Plus, FileText, Clock } from 'lucide-react';
import React from 'react';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import { StatCard } from '@/components/snn/stat-card';
import { useStore } from '@/lib/store';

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
            <div className="mb-6 grid grid-cols-3 gap-4">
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
                <ButtonLink
                    href="/admin/email-notifications/history"
                    className="block"
                >
                    <Card className="h-full transition-shadow hover:shadow-md">
                        <CardContent className="py-4 text-center">
                            <Clock className="mx-auto mb-1 h-6 w-6 text-gold" />
                            <p className="text-xs text-ink/60">View History</p>
                        </CardContent>
                    </Card>
                </ButtonLink>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                <ButtonLink href="/admin/email-notifications/compose">
                    <Card className="transition-shadow hover:shadow-md">
                        <CardContent>
                            <h3 className="mb-1 font-semibold text-brand">
                                Compose Email
                            </h3>
                            <p className="text-sm text-ink/60">
                                Send a simulated email to members
                            </p>
                        </CardContent>
                    </Card>
                </ButtonLink>
                <ButtonLink href="/admin/email-notifications/templates">
                    <Card className="transition-shadow hover:shadow-md">
                        <CardContent>
                            <h3 className="mb-1 font-semibold text-brand">
                                Email Templates
                            </h3>
                            <p className="text-sm text-ink/60">
                                Manage email templates
                            </p>
                        </CardContent>
                    </Card>
                </ButtonLink>
                <ButtonLink href="/admin/email-notifications/history">
                    <Card className="transition-shadow hover:shadow-md">
                        <CardContent>
                            <h3 className="mb-1 font-semibold text-brand">
                                Email History
                            </h3>
                            <p className="text-sm text-ink/60">
                                View sent email log
                            </p>
                        </CardContent>
                    </Card>
                </ButtonLink>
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
