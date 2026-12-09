import { Save, Info } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useStore } from '@/lib/store';

export default function PaymentSettingsPage() {
    const { data, dispatch } = useStore();
    const toast = useToast();
    const [form, setForm] = useState(data.settings);

    const handleSave = () => {
        dispatch({ type: 'UPDATE_SETTINGS', settings: form });
        toast.success('Payment settings saved');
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
            <div className="max-w-2xl space-y-4">
                <Card className="bg-sage/40">
                    <CardContent>
                        <div className="flex items-start gap-2">
                            <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
                            <p className="text-xs text-ink/70">
                                <strong>Zelle Only.</strong> SNN does not use
                                Stripe, PayPal, or any other payment gateway.
                                All payments occur outside this website. The
                                prototype only demonstrates contribution
                                tracking and a manual verification workflow.
                            </p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Zelle Configuration (Simulated)</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input
                            label="Recipient Name"
                            value={form.zelleRecipientName}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    zelleRecipientName: e.target.value,
                                })
                            }
                        />
                        <Input
                            label="Zelle Email/Phone"
                            value={form.zelleEmail}
                            onChange={(e) =>
                                setForm({ ...form, zelleEmail: e.target.value })
                            }
                        />
                        <div className="rounded-md border border-warning/20 bg-warning-soft p-3">
                            <p className="text-xs text-warning">
                                Use clearly fictional payment details. Do not
                                enter real payment destination information in
                                this prototype.
                            </p>
                        </div>
                        <div className="flex justify-end border-t border-sage/70 pt-4">
                            <Button
                                onClick={handleSave}
                                leftIcon={<Save className="h-4 w-4" />}
                            >
                                Save Changes
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
