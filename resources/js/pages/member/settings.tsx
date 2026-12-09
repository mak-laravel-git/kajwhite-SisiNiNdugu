import { RotateCcw, Save } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Select } from '@/components/snn/input';
import { ConfirmDialog } from '@/components/snn/modal';
import { MemberPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useStore } from '@/lib/store';

export default function MemberSettingsPage() {
    const { resetData } = useStore();
    const toast = useToast();
    const [prefs, setPrefs] = useState({
        emailNotifications: true,
        campaignAlerts: true,
        announcementAlerts: true,
        paymentConfirmations: true,
        weeklyDigest: false,
    });
    const [resetOpen, setResetOpen] = useState(false);

    const handleSave = () => {
        toast.success('Settings saved', 'Your preferences have been updated.');
    };

    const handleReset = () => {
        resetData();
        toast.success(
            'Demo data reset',
            'All prototype data has been restored to defaults.',
        );
        setTimeout(() => window.location.reload(), 800);
    };

    return (
        <MemberPage
            title="Account Settings"
            description="Manage your preferences and account"
        >
            <div className="max-w-3xl space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Notification Preferences</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {[
                            {
                                key: 'emailNotifications',
                                label: 'Email notifications',
                                desc: 'Receive notifications via email (simulated)',
                            },
                            {
                                key: 'campaignAlerts',
                                label: 'Campaign alerts',
                                desc: 'Be notified when new campaigns are announced',
                            },
                            {
                                key: 'announcementAlerts',
                                label: 'Announcement alerts',
                                desc: 'Be notified when new announcements are published',
                            },
                            {
                                key: 'paymentConfirmations',
                                label: 'Payment confirmations',
                                desc: 'Be notified when your payments are verified',
                            },
                            {
                                key: 'weeklyDigest',
                                label: 'Weekly digest',
                                desc: 'Receive a weekly summary of community activity',
                            },
                        ].map((p) => (
                            <Label
                                key={p.key}
                                className="flex cursor-pointer items-start justify-between gap-3 rounded-md border border-sage/70 p-3 hover:bg-ivory/50"
                            >
                                <div>
                                    <p className="text-sm font-medium text-ink">
                                        {p.label}
                                    </p>
                                    <p className="text-xs text-ink/60">
                                        {p.desc}
                                    </p>
                                </div>
                                <Checkbox
                                    checked={(prefs as any)[p.key]}
                                    onCheckedChange={(v) =>
                                        setPrefs({
                                            ...prefs,
                                            [p.key]: v === true,
                                        })
                                    }
                                    className="mt-1"
                                />
                            </Label>
                        ))}
                        <div className="flex justify-end border-t border-sage/70 pt-3">
                            <Button
                                onClick={handleSave}
                                leftIcon={<Save className="h-4 w-4" />}
                            >
                                Save Preferences
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Display Preferences</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Select label="Date Format" defaultValue="MMM D, YYYY">
                            <option value="MMM D, YYYY">
                                MMM D, YYYY (e.g. Feb 15, 2026)
                            </option>
                            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                            <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                        </Select>
                        <Select
                            label="Timezone"
                            defaultValue="America/New_York"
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
                        <div className="flex justify-end">
                            <Button
                                onClick={handleSave}
                                variant="outline"
                                leftIcon={<Save className="h-4 w-4" />}
                            >
                                Save
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-l-4 border-l-error">
                    <CardHeader>
                        <CardTitle className="text-error">
                            Danger Zone
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <p className="text-sm font-medium text-ink">
                                    Reset demo data
                                </p>
                                <p className="text-xs text-ink/60">
                                    Restore all prototype data to its original
                                    state. All changes will be lost.
                                </p>
                            </div>
                            <Button
                                variant="danger"
                                size="sm"
                                onClick={() => setResetOpen(true)}
                                leftIcon={<RotateCcw className="h-4 w-4" />}
                            >
                                Reset
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <ConfirmDialog
                open={resetOpen}
                onClose={() => setResetOpen(false)}
                onConfirm={handleReset}
                title="Reset all demo data?"
                description="This will restore all members, campaigns, contributions, and other data to the original prototype state. All changes you've made will be lost. This cannot be undone."
                confirmLabel="Yes, reset all data"
                danger
            />
        </MemberPage>
    );
}
