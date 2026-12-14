import React from 'react';
import { AdminPage } from '@/components/snn/page';
import { RuleList } from '@/components/snn/rule-list';

export default function PrivacySettingsPage() {
    return (
        <AdminPage
            title="Privacy"
            description="Who can see what. These rules are built into the system."
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Settings', href: '/admin/settings' },
                { label: 'Privacy' },
            ]}
        >
            <div className="max-w-2xl">
                <RuleList
                    title="Data Visibility"
                    rules={[
                        {
                            label: 'Member records',
                            value: 'The member and administrators',
                            note: 'There is no member directory.',
                        },
                        {
                            label: 'Claims and documents',
                            value: 'The claimant and administrators',
                        },
                        {
                            label: 'Payments and receipts',
                            value: 'The paying member and administrators',
                        },
                        {
                            label: 'Campaigns',
                            value: 'Public or members only',
                            note: 'Chosen for each campaign.',
                        },
                        {
                            label: 'Fund distributions',
                            value: 'Administrators, plus the recipient if allowed',
                            note: 'Set on each distribution record.',
                        },
                    ]}
                />
            </div>
        </AdminPage>
    );
}
