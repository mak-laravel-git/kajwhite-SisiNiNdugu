import { Save, Send, Info } from 'lucide-react';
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
import { useToast } from '@/components/snn/toast';

export default function EmailSettingsPage() {
    const toast = useToast();
    const [form, setForm] = useState({
        provider: 'simulated',
        senderName: 'Sisi Ni Ndugu',
        senderEmail: 'noreply@snn.example',
    });

    const handleSave = () => toast.success('Email settings saved (simulated)');
    const handleTest = () =>
        toast.success(
            'Test email sent (simulated)',
            'In production, this would send a test email to verify SMTP configuration.',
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
            <div className="max-w-2xl space-y-4">
                <Card className="bg-sage/40">
                    <CardContent>
                        <div className="flex items-start gap-2">
                            <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
                            <p className="text-xs text-ink/70">
                                This is a simulated SMTP configuration form. No
                                real SMTP credentials are stored or used. The
                                prototype logs emails in the Email History
                                instead of sending them.
                            </p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>SMTP Configuration (Simulated)</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Select
                            label="Email Provider"
                            value={form.provider}
                            onChange={(e) =>
                                setForm({ ...form, provider: e.target.value })
                            }
                        >
                            <option value="simulated">
                                Simulated (No Real Sending)
                            </option>
                            <option value="smtp">SMTP (Production Only)</option>
                            <option value="sendgrid">
                                SendGrid (Production Only)
                            </option>
                            <option value="mailgun">
                                Mailgun (Production Only)
                            </option>
                        </Select>
                        <Input
                            label="Sender Name"
                            value={form.senderName}
                            onChange={(e) =>
                                setForm({ ...form, senderName: e.target.value })
                            }
                        />
                        <Input
                            label="Sender Email"
                            type="email"
                            value={form.senderEmail}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    senderEmail: e.target.value,
                                })
                            }
                        />
                        <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                            <Button
                                variant="outline"
                                onClick={handleTest}
                                leftIcon={<Send className="h-4 w-4" />}
                            >
                                Send Test Email
                            </Button>
                            <Button
                                onClick={handleSave}
                                leftIcon={<Save className="h-4 w-4" />}
                            >
                                Save Settings
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
