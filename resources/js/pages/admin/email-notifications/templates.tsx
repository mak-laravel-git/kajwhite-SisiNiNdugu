import { FileText } from 'lucide-react';
import React from 'react';
import { Card, CardContent } from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import { Table, TableRow, TableCell } from '@/components/snn/table';

const TEMPLATES = [
    { name: 'Registration Confirmation', desc: 'Sent when a member registers' },
    {
        name: 'Application Approval',
        desc: 'Sent when an application is approved',
    },
    {
        name: 'Application Rejection',
        desc: 'Sent when an application is rejected',
    },
    { name: 'Account Activation', desc: 'Sent with account activation link' },
    { name: 'Password Reset', desc: 'Sent for password reset requests' },
    {
        name: 'New Campaign Announcement',
        desc: 'Sent when a new campaign is published',
    },
    {
        name: 'Contribution Reminder',
        desc: 'Sent before contribution deadline',
    },
    { name: 'Overdue Reminder', desc: 'Sent when contribution is overdue' },
    { name: 'Payment Verification', desc: 'Sent when payment is verified' },
    {
        name: 'Death Announcement',
        desc: 'Sent when an announcement is published',
    },
    {
        name: 'Membership Status Update',
        desc: 'Sent when membership status changes',
    },
];

export default function TemplatesPage() {
    return (
        <AdminPage
            title="Email Templates"
            description="Manage email notification templates"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Email', href: '/admin/email-notifications' },
                { label: 'Templates' },
            ]}
        >
            <Card>
                <CardContent>
                    <Table headers={['Template', 'Description', '']}>
                        {TEMPLATES.map((t) => (
                            <TableRow key={t.name}>
                                <TableCell className="text-sm font-medium text-brand">
                                    <span className="flex items-center gap-2">
                                        <FileText className="h-4 w-4 text-gold" />
                                        {t.name}
                                    </span>
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {t.desc}
                                </TableCell>
                                <TableCell>
                                    <span className="cursor-pointer text-xs text-brand hover:underline">
                                        Edit Template
                                    </span>
                                </TableCell>
                            </TableRow>
                        ))}
                    </Table>
                    <p className="mt-4 text-center text-xs text-ink/50">
                        Template editing is a simulated feature in this
                        prototype.
                    </p>
                </CardContent>
            </Card>
        </AdminPage>
    );
}
