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
import { PHONE_PLACEHOLDER } from '@/lib/phone';
import { destroy, testSend, update } from '@/routes/admin/settings/sms';

interface SmsSettings {
    custom: boolean;
    driver: 'log' | 'twilio';
    accountSid: string;
    hasToken: boolean;
    fromNumber: string;
    messagingServiceSid: string;
    events: Record<string, boolean>;
}

export default function SmsSettingsPage() {
    const { settings, eventLabels, testRecipient } = usePage<{
        settings: SmsSettings;
        eventLabels: Record<string, string>;
        testRecipient: string;
    }>().props;
    const form = useForm({
        driver: settings.driver,
        account_sid: settings.accountSid,
        auth_token: '',
        from_number: settings.fromNumber,
        messaging_service_sid: settings.messagingServiceSid,
        events: settings.events,
        current_password: '',
    });
    const [testNumber, setTestNumber] = useState(testRecipient);
    const [testError, setTestError] = useState<string>();
    const [testing, setTesting] = useState(false);
    const live = form.data.driver === 'twilio';

    const options = {
        preserveScroll: true,
        onFinish: () => form.reset('auth_token', 'current_password'),
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        form.put(update.url(), options);
    };

    const handleTest = () =>
        router.post(
            testSend.url(),
            { to: testNumber },
            {
                preserveScroll: true,
                onStart: () => {
                    setTesting(true);
                    setTestError(undefined);
                },
                onError: (errors) => setTestError(errors.to),
                onFinish: () => setTesting(false),
            },
        );

    return (
        <AdminPage
            title="SMS Settings"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Settings', href: '/admin/settings' },
                { label: 'SMS' },
            ]}
        >
            <form onSubmit={handleSave} className="space-y-4">
                <Card className="bg-sage/40">
                    <CardContent>
                        <div className="flex items-start gap-2">
                            <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
                            <p className="text-xs text-ink/70">
                                {settings.driver === 'twilio'
                                    ? 'Texts are sent to members’ phones through Twilio.'
                                    : 'Log only: texts are recorded in SMS History but not sent to any phone.'}{' '}
                                {settings.custom
                                    ? 'These settings were saved here and override the server’s.'
                                    : 'These are the server’s default settings. Save the form to use your own.'}
                            </p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Provider</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Select
                            label="Mode"
                            value={form.data.driver}
                            onChange={(e) =>
                                form.setData(
                                    'driver',
                                    e.target.value as 'log' | 'twilio',
                                )
                            }
                            error={form.errors.driver}
                        >
                            <option value="log">
                                Log only (nothing is sent)
                            </option>
                            <option value="twilio">
                                Twilio (send for real)
                            </option>
                        </Select>
                        {live && (
                            <>
                                <Input
                                    label="Account SID"
                                    autoComplete="off"
                                    value={form.data.account_sid}
                                    onChange={(e) =>
                                        form.setData(
                                            'account_sid',
                                            e.target.value,
                                        )
                                    }
                                    error={form.errors.account_sid}
                                    hint="Starts with AC"
                                    required
                                />
                                <Input
                                    label="Auth Token"
                                    type="password"
                                    autoComplete="new-password"
                                    value={form.data.auth_token}
                                    onChange={(e) =>
                                        form.setData(
                                            'auth_token',
                                            e.target.value,
                                        )
                                    }
                                    error={form.errors.auth_token}
                                    hint={
                                        settings.hasToken
                                            ? 'A token is saved. Leave blank to keep it.'
                                            : undefined
                                    }
                                />
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Input
                                        label="From Number"
                                        value={form.data.from_number}
                                        onChange={(e) =>
                                            form.setData(
                                                'from_number',
                                                e.target.value,
                                            )
                                        }
                                        error={form.errors.from_number}
                                        placeholder={PHONE_PLACEHOLDER}
                                        hint="Your Twilio number"
                                    />
                                    <Input
                                        label="Messaging Service SID"
                                        value={form.data.messaging_service_sid}
                                        onChange={(e) =>
                                            form.setData(
                                                'messaging_service_sid',
                                                e.target.value,
                                            )
                                        }
                                        error={
                                            form.errors.messaging_service_sid
                                        }
                                        hint="Optional, starts with MG. Used instead of the number."
                                    />
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Which texts are sent</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {Object.entries(eventLabels).map(([event, label]) => (
                            <label
                                key={event}
                                className="flex items-center gap-2 text-sm text-ink"
                            >
                                <input
                                    type="checkbox"
                                    checked={form.data.events[event] ?? false}
                                    onChange={(e) =>
                                        form.setData('events', {
                                            ...form.data.events,
                                            [event]: e.target.checked,
                                        })
                                    }
                                />
                                {label}
                            </label>
                        ))}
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
                                hint="Required to change SMS settings"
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
                    <CardHeader>
                        <CardTitle>Send a test text</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <p className="text-sm text-ink/70">
                            Uses the saved settings only. The result appears in
                            SMS History.
                        </p>
                        <div className="flex flex-wrap items-end gap-3">
                            <div className="min-w-56 flex-1">
                                <Input
                                    label="Phone Number"
                                    value={testNumber}
                                    onChange={(e) =>
                                        setTestNumber(e.target.value)
                                    }
                                    error={testError}
                                    placeholder={PHONE_PLACEHOLDER}
                                />
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={testing || testNumber === ''}
                                onClick={handleTest}
                                leftIcon={<Send className="h-4 w-4" />}
                            >
                                {testing ? 'Sending…' : 'Send Test Text'}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </form>
        </AdminPage>
    );
}
