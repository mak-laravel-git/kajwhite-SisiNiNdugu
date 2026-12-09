import { Save } from 'lucide-react';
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
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

export default function PrivacySettingsPage() {
    const toast = useToast();
    const [prefs, setPrefs] = useState({
        publicCampaignInfo: true,
        claimVisibility: false,
        fundDistributionVisibility: false,
        memberDataAccess: false,
        dataRetentionDays: 365,
    });

    const handleSave = () => toast.success('Privacy settings saved');

    return (
        <AdminPage
            title="Privacy Settings"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Settings', href: '/admin/settings' },
                { label: 'Privacy' },
            ]}
        >
            <div className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Data Visibility & Privacy</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {[
                            {
                                key: 'publicCampaignInfo',
                                label: 'Show campaign info publicly',
                                desc: 'Active/completed campaigns visible on public website',
                            },
                            {
                                key: 'claimVisibility',
                                label: 'Show claim details to members',
                                desc: 'Allow members to see claim information',
                            },
                            {
                                key: 'fundDistributionVisibility',
                                label: 'Show fund distribution publicly',
                                desc: 'Display distribution amounts on public pages',
                            },
                            {
                                key: 'memberDataAccess',
                                label: 'Allow members to see other member names',
                                desc: 'Member directory visibility',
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
                        <div className="border-t border-sage/70 pt-3">
                            <p className="mb-2 text-sm font-medium text-ink">
                                Data Retention (days)
                            </p>
                            <Input
                                type="number"
                                value={prefs.dataRetentionDays}
                                onChange={(e) =>
                                    setPrefs({
                                        ...prefs,
                                        dataRetentionDays: Number(
                                            e.target.value,
                                        ),
                                    })
                                }
                                className="w-full sm:w-48"
                            />
                            <p className="mt-1 text-xs text-ink/50">
                                Number of days to retain member data after
                                membership ends
                            </p>
                        </div>
                        <div className="flex justify-end border-t border-sage/70 pt-3">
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
