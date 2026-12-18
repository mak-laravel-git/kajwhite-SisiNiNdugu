import { useForm, usePage } from '@inertiajs/react';
import { Save } from 'lucide-react';
import React from 'react';
import FileUpload from '@/components/file-upload';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { submitMultipart } from '@/lib/uploads';
import { update } from '@/routes/admin/settings/general';

export default function GeneralSettingsPage() {
    const { settings, logoUrl, hasCustomLogo, currency, timezone } = usePage<{
        settings: { name: string; email: string; phones: string[] };
        logoUrl: string;
        hasCustomLogo: boolean;
        currency: string;
        timezone: string;
    }>().props;
    const form = useForm({
        name: settings.name,
        email: settings.email,
        phones: [settings.phones[0] ?? '', settings.phones[1] ?? ''],
        logo: null as File | null,
        removeLogo: false,
    });
    const errors = form.errors as Record<string, string | undefined>;

    const setPhone = (index: number, value: string) =>
        form.setData(
            'phones',
            form.data.phones.map((phone, i) => (i === index ? value : phone)),
        );

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        submitMultipart(form, update.url(), { method: 'put' });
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
            <form onSubmit={handleSave} className="w-full">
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
                        <div className="space-y-2">
                            <p className="text-sm font-medium text-ink">
                                Logo (optional)
                            </p>
                            <div className="flex items-center gap-4">
                                <div className="flex h-16 items-center rounded-md bg-sage/40 px-3">
                                    <img
                                        src={logoUrl}
                                        alt="Current logo"
                                        className="h-12 w-auto"
                                    />
                                </div>
                                {hasCustomLogo && !form.data.logo && (
                                    <label className="flex items-center gap-2 text-sm text-ink/80">
                                        <input
                                            type="checkbox"
                                            checked={form.data.removeLogo}
                                            onChange={(e) =>
                                                form.setData(
                                                    'removeLogo',
                                                    e.target.checked,
                                                )
                                            }
                                        />
                                        Remove the custom logo (use the default)
                                    </label>
                                )}
                            </div>
                            <FileUpload
                                accept=".png,.jpg,.jpeg,.webp"
                                maxSize={2}
                                maxFiles={1}
                                classNames={{ card: 'max-w-xs' }}
                                value={form.data.logo}
                                onChange={(next) =>
                                    form.setData((current) => ({
                                        ...current,
                                        logo: Array.isArray(next)
                                            ? (next[0] ?? null)
                                            : next,
                                        removeLogo: false,
                                    }))
                                }
                                placeholder={
                                    hasCustomLogo
                                        ? 'Upload a new logo to replace it'
                                        : 'Upload a logo'
                                }
                                hint="PNG, JPG or WEBP, up to 2 MB. A transparent PNG works best."
                                error={errors.logo}
                            />
                        </div>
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
