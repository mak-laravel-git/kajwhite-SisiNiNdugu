import { useForm, usePage } from '@inertiajs/react';
import { Save } from 'lucide-react';
import React from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { update } from '@/routes/admin/settings/general';

export default function GeneralSettingsPage() {
    const { settings, currency, timezone } = usePage<{
        settings: { name: string; email: string; phones: string[] };
        currency: string;
        timezone: string;
    }>().props;
    const form = useForm({
        name: settings.name,
        email: settings.email,
        phones: [settings.phones[0] ?? '', settings.phones[1] ?? ''],
    });
    const errors = form.errors as Record<string, string | undefined>;

    const setPhone = (index: number, value: string) =>
        form.setData(
            'phones',
            form.data.phones.map((phone, i) => (i === index ? value : phone)),
        );

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        form.put(update.url(), { preserveScroll: true });
    };

    return (
        <AdminPage
            title="General Settings"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Settings', href: '/admin/settings' },
                { label: 'General' },
            ]}
        >
            <form onSubmit={handleSave} className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Organization Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-xs text-ink/60">
                            Shown on the public website. Replies to emails sent
                            from the website come back to the official email.
                        </p>
                        <Input
                            label="Organization Name"
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            error={errors.name}
                            required
                        />
                        <Input
                            label="Official Email"
                            type="email"
                            value={form.data.email}
                            onChange={(e) =>
                                form.setData('email', e.target.value)
                            }
                            error={errors.email}
                            required
                        />
                        <Input
                            label="Contact Number 1 (WhatsApp)"
                            value={form.data.phones[0]}
                            onChange={(e) => setPhone(0, e.target.value)}
                            error={errors['phones.0']}
                            hint="Include the country code, e.g. +1 301-281-7158"
                            required
                        />
                        <Input
                            label="Contact Number 2 (WhatsApp)"
                            value={form.data.phones[1]}
                            onChange={(e) => setPhone(1, e.target.value)}
                            error={errors['phones.1']}
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Input label="Currency" value={currency} readOnly />
                            <Input
                                label="Timezone"
                                value={timezone}
                                hint="Used for deadlines and daily jobs"
                                readOnly
                            />
                        </div>
                        <div className="flex justify-end border-t border-sage/70 pt-4">
                            <Button
                                type="submit"
                                disabled={form.processing}
                                leftIcon={<Save className="h-4 w-4" />}
                            >
                                Save Changes
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </form>
        </AdminPage>
    );
}
