import { usePage } from '@inertiajs/react';
import React from 'react';
import { AdminPage } from '@/components/snn/page';
import { RuleList } from '@/components/snn/rule-list';

const days = (count: number) => `${count} ${count === 1 ? 'day' : 'days'}`;

export default function MembershipSettingsPage() {
    const { rules } = usePage<{
        rules: {
            joiningFee: number;
            probationDays: number;
            reapplicationWaitDays: number;
            suspensionGraceDays: number;
        };
    }>().props;

    return (
        <AdminPage
            title="Membership Rules"
            description="Organization rules the system applies. They cannot be changed here."
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Settings', href: '/admin/settings' },
                { label: 'Membership' },
            ]}
        >
            <div className="max-w-2xl">
                <RuleList
                    title="Membership"
                    rules={[
                        {
                            label: 'Joining fee',
                            value: `$${rules.joiningFee} one time`,
                            note: 'Existing members are exempt.',
                        },
                        {
                            label: 'Probation period',
                            value: days(rules.probationDays),
                            note: 'Counted from the joining fee payment date.',
                        },
                        {
                            label: 'Reapplication wait',
                            value: days(rules.reapplicationWaitDays),
                            note: 'After a rejection or removal.',
                        },
                        {
                            label: 'Suspension grace period',
                            value: days(rules.suspensionGraceDays),
                            note: 'Time after a missed campaign deadline before suspension.',
                        },
                    ]}
                />
            </div>
        </AdminPage>
    );
}
