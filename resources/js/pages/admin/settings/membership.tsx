import { Save, Info } from 'lucide-react';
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
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useStore } from '@/lib/store';

export default function MembershipSettingsPage() {
    const { data, dispatch } = useStore();
    const toast = useToast();
    const [form, setForm] = useState(data.settings);

    const handleSave = () => {
        dispatch({ type: 'UPDATE_SETTINGS', settings: form });
        toast.success('Membership settings saved');
    };

    return (
        <AdminPage
            title="Membership Settings"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Settings', href: '/admin/settings' },
                { label: 'Membership' },
            ]}
        >
            <div className="max-w-2xl space-y-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Confirmed Settings</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input
                            label="Joining Fee ($)"
                            type="number"
                            value={form.joiningFee}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    joiningFee: Number(e.target.value),
                                })
                            }
                        />
                        <Input
                            label="Probation Period (days)"
                            type="number"
                            value={form.probationPeriodDays}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    probationPeriodDays: Number(e.target.value),
                                })
                            }
                        />
                        <Input
                            label="Reapplication Waiting Period (days)"
                            type="number"
                            value={form.reapplicationWaitingPeriodDays}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    reapplicationWaitingPeriodDays: Number(
                                        e.target.value,
                                    ),
                                })
                            }
                        />
                    </CardContent>
                </Card>
                <Card className="border-l-4 border-l-warning">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Info className="h-4 w-4 text-warning" />{' '}
                            Provisional (Configurable) Settings
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-xs text-ink/60">
                            These settings are not yet confirmed by the client.
                            They are configurable for prototype demonstration
                            only.
                        </p>
                        <Select
                            label="Joining Fee Payment Timing"
                            value={form.joiningFeeTiming}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    joiningFeeTiming: e.target.value as any,
                                })
                            }
                        >
                            <option value="before_approval">
                                Before Approval
                            </option>
                            <option value="after_approval">
                                After Approval
                            </option>
                            <option value="configurable">
                                Configurable (pending confirmation)
                            </option>
                        </Select>
                        <Select
                            label="Probation Start Event"
                            value={form.probationStartEvent}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    probationStartEvent: e.target.value as any,
                                })
                            }
                        >
                            <option value="approval_date">Approval Date</option>
                            <option value="joining_fee_verification">
                                Joining Fee Verification
                            </option>
                            <option value="configurable">
                                Configurable (pending confirmation)
                            </option>
                        </Select>
                        <Label className="flex items-center gap-2 text-sm">
                            <Checkbox
                                checked={form.existingMemberJoiningFeeExempt}
                                onCheckedChange={(v) =>
                                    setForm({
                                        ...form,
                                        existingMemberJoiningFeeExempt:
                                            v === true,
                                    })
                                }
                            />{' '}
                            Existing members exempt from joining fee
                        </Label>
                        <Label className="flex items-center gap-2 text-sm">
                            <Checkbox
                                checked={form.existingMemberProbationExempt}
                                onCheckedChange={(v) =>
                                    setForm({
                                        ...form,
                                        existingMemberProbationExempt:
                                            v === true,
                                    })
                                }
                            />{' '}
                            Existing members exempt from probation
                        </Label>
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
