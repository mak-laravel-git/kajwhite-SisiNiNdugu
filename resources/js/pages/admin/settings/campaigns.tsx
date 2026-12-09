import { Save } from 'lucide-react';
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
import { useStore } from '@/lib/store';

export default function CampaignSettingsPage() {
    const { data, dispatch } = useStore();
    const toast = useToast();
    const [form, setForm] = useState(data.settings);

    const handleSave = () => {
        dispatch({ type: 'UPDATE_SETTINGS', settings: form });
        toast.success('Campaign settings saved');
    };

    return (
        <AdminPage
            title="Campaign Settings"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Settings', href: '/admin/settings' },
                { label: 'Campaigns' },
            ]}
        >
            <div className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Campaign Configuration</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input
                            label="Default Contribution Deadline (days)"
                            type="number"
                            value={form.campaignDeadlineDays}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    campaignDeadlineDays: Number(
                                        e.target.value,
                                    ),
                                })
                            }
                            hint="Default is 7 days after announcement"
                        />
                        <Input
                            label="Administrative Fee per Contribution ($)"
                            type="number"
                            value={form.administrativeFeePerContribution}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    administrativeFeePerContribution: Number(
                                        e.target.value,
                                    ),
                                })
                            }
                            hint="Paid by fund recipient, not contributors"
                        />
                        <Select
                            label="Late Contribution Handling"
                            value={form.lateContributionHandling}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    lateContributionHandling: e.target
                                        .value as any,
                                })
                            }
                        >
                            <option value="flag_only">Flag Only</option>
                            <option value="allow_with_note">
                                Allow with Note
                            </option>
                            <option value="configurable">
                                Configurable (pending confirmation)
                            </option>
                        </Select>
                        <Select
                            label="Administrative Fee Settlement"
                            value={form.feeSettlement}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    feeSettlement: e.target.value as any,
                                })
                            }
                        >
                            <option value="deducted_from_funds">
                                Deducted from Collected Funds
                            </option>
                            <option value="paid_separately">
                                Paid Separately by Recipient
                            </option>
                            <option value="configurable">
                                Configurable (pending confirmation)
                            </option>
                        </Select>
                        <div className="rounded-md bg-sage/40 p-3">
                            <p className="text-xs text-ink/70">
                                Campaign contributions are mandatory. Only one
                                required contribution per member per campaign.
                                Partial and multiple payments are not supported.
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
