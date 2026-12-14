import { usePage } from '@inertiajs/react';
import React from 'react';
import { AdminPage } from '@/components/snn/page';
import { RuleList } from '@/components/snn/rule-list';

const days = (count: number) => `${count} ${count === 1 ? 'day' : 'days'}`;

export default function CampaignSettingsPage() {
    const { rules } = usePage<{
        rules: {
            deadlineDays: number;
            suspensionGraceDays: number;
            probationDays: number;
            administrativeFee: number;
        };
    }>().props;

    return (
        <AdminPage
            title="Campaign Rules"
            description="Organization rules the system applies. They cannot be changed here."
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Settings', href: '/admin/settings' },
                { label: 'Campaigns' },
            ]}
        >
            <div className="max-w-2xl">
                <RuleList
                    title="Campaigns"
                    rules={[
                        {
                            label: 'Contribution deadline',
                            value: `${days(rules.deadlineDays)} after the announcement`,
                            note: 'Runs to the end of the last day.',
                        },
                        {
                            label: 'Missed deadline',
                            value: `Suspension after ${days(rules.suspensionGraceDays)} of grace`,
                            note: `Reinstated members start a new ${rules.probationDays}-day probation.`,
                        },
                        {
                            label: 'Administrative fee',
                            value: `$${rules.administrativeFee.toFixed(2)} per verified contribution`,
                            note: 'Paid by the fund recipient, not added to a member’s contribution.',
                        },
                        {
                            label: 'Fee settlement',
                            value: 'Chosen for each distribution',
                        },
                    ]}
                />
            </div>
        </AdminPage>
    );
}
