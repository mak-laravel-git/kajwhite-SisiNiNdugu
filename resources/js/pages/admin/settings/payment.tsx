import { useForm, usePage } from '@inertiajs/react';
import { Save, Info } from 'lucide-react';
import React from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Textarea } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { update } from '@/routes/admin/settings/payment';

export default function PaymentSettingsPage() {
    const { settings } = usePage<{
        settings: {
            recipientName: string | null;
            handle: string | null;
            instructions: string | null;
        };
    }>().props;
    const form = useForm({
        recipient_name: settings.recipientName ?? '',
        handle: settings.handle ?? '',
        instructions: settings.instructions ?? '',
        current_password: '',
    });

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        form.put(update.url(), {
            preserveScroll: true,
            onFinish: () => form.reset('current_password'),
        });
    };

    return (
        <AdminPage
            title="Payment Settings"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Settings', href: '/admin/settings' },
                { label: 'Payment' },
            ]}
        >
            <form onSubmit={handleSave} className="max-w-2xl space-y-4">
                <Card className="bg-sage/40">
                    <CardContent>
                        <div className="flex items-start gap-2">
                            <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
                            <p className="text-xs text-ink/70">
                                <strong>Zelle only.</strong> Members pay outside
                                this website, using the details below, then
                                submit their confirmation for verification.
                                Leave both name and Zelle ID blank to show that
                                payment details are not published yet.
                            </p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Zelle Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input
                            label="Recipient Name"
                            value={form.data.recipient_name}
                            onChange={(e) =>
                                form.setData('recipient_name', e.target.value)
                            }
                            error={form.errors.recipient_name}
                        />
                        <Input
                            label="Zelle Email or Phone"
                            value={form.data.handle}
                            onChange={(e) =>
                                form.setData('handle', e.target.value)
                            }
                            error={form.errors.handle}
                        />
                        <Textarea
                            label="Payment Instructions"
                            value={form.data.instructions}
                            onChange={(e) =>
                                form.setData('instructions', e.target.value)
                            }
                            error={form.errors.instructions}
                        />
                        <Input
                            label="Your Password"
                            type="password"
                            autoComplete="current-password"
                            value={form.data.current_password}
                            onChange={(e) =>
                                form.setData('current_password', e.target.value)
                            }
                            error={form.errors.current_password}
                            hint="Required because members send money to these details"
                            required
                        />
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
