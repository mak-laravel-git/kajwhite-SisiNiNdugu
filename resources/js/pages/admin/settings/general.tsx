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

export default function GeneralSettingsPage() {
    const { data, dispatch } = useStore();
    const toast = useToast();
    const [form, setForm] = useState(data.settings);

    const handleSave = () => {
        dispatch({ type: 'UPDATE_SETTINGS', settings: form });
        toast.success('Settings saved');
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
            <div className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Organization Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input
                            label="Organization Name"
                            value={form.organizationName}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    organizationName: e.target.value,
                                })
                            }
                        />
                        <Input
                            label="Official Email"
                            type="email"
                            value={form.officialEmail}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    officialEmail: e.target.value,
                                })
                            }
                        />
                        <Input
                            label="Contact Number 1"
                            value={form.contactNumbers[0]}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    contactNumbers: [
                                        e.target.value,
                                        ...form.contactNumbers.slice(1),
                                    ],
                                })
                            }
                        />
                        <Input
                            label="Contact Number 2"
                            value={form.contactNumbers[1]}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    contactNumbers: [
                                        form.contactNumbers[0],
                                        e.target.value,
                                    ],
                                })
                            }
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Select
                                label="Timezone"
                                value={form.timezone}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        timezone: e.target.value,
                                    })
                                }
                            >
                                <option value="America/New_York">
                                    Eastern (America/New_York)
                                </option>
                                <option value="America/Chicago">
                                    Central (America/Chicago)
                                </option>
                                <option value="America/Denver">
                                    Mountain (America/Denver)
                                </option>
                                <option value="America/Los_Angeles">
                                    Pacific (America/Los_Angeles)
                                </option>
                            </Select>
                            <Select
                                label="Currency"
                                value={form.currency}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        currency: e.target.value,
                                    })
                                }
                            >
                                <option value="USD">USD ($)</option>
                            </Select>
                        </div>
                        <Input
                            label="Date Format"
                            value={form.dateFormat}
                            onChange={(e) =>
                                setForm({ ...form, dateFormat: e.target.value })
                            }
                        />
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
