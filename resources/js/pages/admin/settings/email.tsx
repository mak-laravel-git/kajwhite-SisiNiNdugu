import { router, useForm, usePage } from '@inertiajs/react';
import { Save, Send, Info, RotateCcw } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { destroy, testSend, update } from '@/routes/admin/settings/email';

interface EmailSettings {
    custom: boolean;
    host: string;
    port: number;
    encryption: string;
    username: string;
    hasPassword: boolean;
    fromAddress: string;
    fromName: string;
}

export default function EmailSettingsPage() {
    const { settings, testRecipient } = usePage<{
        settings: EmailSettings;
        testRecipient: string;
    }>().props;
    const form = useForm({
        host: settings.host,
        port: String(settings.port),
        encryption: settings.encryption,
        username: settings.username,
        password: '',
        from_address: settings.fromAddress,
        from_name: settings.fromName,
        current_password: '',
    });
    const [testing, setTesting] = useState(false);

    const options = {
        preserveScroll: true,
        onFinish: () => form.reset('password', 'current_password'),
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        form.put(update.url(), options);
    };

    const handleTest = () =>
        router.post(
            testSend.url(),
            {},
            {
                preserveScroll: true,
                onStart: () => setTesting(true),
                onFinish: () => setTesting(false),
            },
        );

    return (
        <AdminPage
            title="Email Settings"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Settings', href: '/admin/settings' },
                { label: 'Email' },
            ]}
        >
            <form onSubmit={handleSave} className="max-w-2xl space-y-4">
                <Card className="bg-sage/40">
                    <CardContent>
                        <div className="flex items-start gap-2">
                            <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
                            <p className="text-xs text-ink/70">
                                {settings.custom
                                    ? 'Emails are sent with the SMTP settings saved here. If they fail, the server’s default settings are used instead.'
                                    : 'Emails are sent with the server’s default settings. Save the form to use your own SMTP account.'}
                            </p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>SMTP Configuration</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input
                            label="SMTP Host"
                            value={form.data.host}
                            onChange={(e) =>
                                form.setData('host', e.target.value)
                            }
                            error={form.errors.host}
                            required
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Select
                                label="Encryption"
                                value={form.data.encryption}
                                onChange={(e) =>
                                    form.setData('encryption', e.target.value)
                                }
                                error={form.errors.encryption}
                            >
                                <option value="ssl">SSL (usually 465)</option>
                                <option value="tls">
                                    STARTTLS (usually 587)
                                </option>
                            </Select>
                            <Input
                                label="Port"
                                type="number"
                                value={form.data.port}
                                onChange={(e) =>
                                    form.setData('port', e.target.value)
                                }
                                error={form.errors.port}
                                required
                            />
                        </div>
                        <Input
                            label="Username"
                            autoComplete="off"
                            value={form.data.username}
                            onChange={(e) =>
                                form.setData('username', e.target.value)
                            }
                            error={form.errors.username}
                        />
                        <Input
                            label="Password"
                            type="password"
                            autoComplete="new-password"
                            value={form.data.password}
                            onChange={(e) =>
                                form.setData('password', e.target.value)
                            }
                            error={form.errors.password}
                            hint={
                                settings.hasPassword
                                    ? 'A password is saved. Leave blank to keep it.'
                                    : undefined
                            }
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Input
                                label="Sender Name"
                                value={form.data.from_name}
                                onChange={(e) =>
                                    form.setData('from_name', e.target.value)
                                }
                                error={form.errors.from_name}
                                required
                            />
                            <Input
                                label="Sender Email"
                                type="email"
                                value={form.data.from_address}
                                onChange={(e) =>
                                    form.setData('from_address', e.target.value)
                                }
                                error={form.errors.from_address}
                                required
                            />
                        </div>
                        <div className="border-t border-sage/70 pt-4">
                            <Input
                                label="Your Password"
                                type="password"
                                autoComplete="current-password"
                                value={form.data.current_password}
                                onChange={(e) =>
                                    form.setData(
                                        'current_password',
                                        e.target.value,
                                    )
                                }
                                error={form.errors.current_password}
                                hint="Required to change email settings"
                                required
                            />
                        </div>
                        <div className="flex flex-wrap justify-end gap-2">
                            {settings.custom && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={form.processing}
                                    onClick={() =>
                                        form.delete(destroy.url(), options)
                                    }
                                    leftIcon={<RotateCcw className="h-4 w-4" />}
                                >
                                    Use Server Default
                                </Button>
                            )}
                            <Button
                                type="submit"
                                disabled={form.processing}
                                leftIcon={<Save className="h-4 w-4" />}
                            >
                                Save Settings
                            </Button>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="text-sm text-ink/70">
                                Send a test email to {testRecipient} using the
                                saved settings only.
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={testing}
                                onClick={handleTest}
                                leftIcon={<Send className="h-4 w-4" />}
                            >
                                {testing ? 'Sending…' : 'Send Test Email'}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </form>
        </AdminPage>
    );
}
