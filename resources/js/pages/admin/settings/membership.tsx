import { useForm, usePage } from '@inertiajs/react';
import { Save } from 'lucide-react';
import React from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { RuleList } from '@/components/snn/rule-list';
import { Table, TableCell, TableRow } from '@/components/snn/table';
import { formatCurrency, formatDate } from '@/lib/utils';
import { update } from '@/routes/admin/settings/membership';

const days = (count: number) => `${count} ${count === 1 ? 'day' : 'days'}`;

type FeeChange = {
    id: string;
    changedAt: string | null;
    changedBy: string | null;
    oldAmountCents: number;
    newAmountCents: number;
    note: string | null;
};

export default function MembershipSettingsPage() {
    const { rules, feeHistory } = usePage<{
        rules: {
            annualFee: number;
            probationDays: number;
            reapplicationWaitDays: number;
            suspensionGraceDays: number;
        };
        feeHistory: FeeChange[];
    }>().props;
    const form = useForm({
        amount: String(rules.annualFee),
        note: '',
        current_password: '',
    });

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        form.put(update.url(), {
            preserveScroll: true,
            onSuccess: () => form.reset('note'),
            onFinish: () => form.reset('current_password'),
        });
    };

    return (
        <AdminPage
            title="Membership Rules"
            description="The annual membership fee can be changed here. The other rules are fixed."
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Settings', href: '/admin/settings' },
                { label: 'Membership' },
            ]}
        >
            <div className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-2">
                    <RuleList
                        title="Membership"
                        rules={[
                            {
                                label: 'Annual membership fee',
                                value: `${formatCurrency(rules.annualFee)} per year`,
                                note: 'Due by January 31. New members pay at registration, then renew yearly. Unpaid 30 days after the due date removes the member.',
                            },
                            {
                                label: 'Probation period',
                                value: days(rules.probationDays),
                                note: 'Counted from approval. A late fee or contribution starts it again.',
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

                    <form onSubmit={handleSave}>
                        <Card>
                            <CardHeader>
                                <CardTitle>Change annual fee</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <Input
                                    label="Annual fee (USD)"
                                    type="number"
                                    min="1"
                                    max="1000"
                                    step="0.01"
                                    value={form.data.amount}
                                    onChange={(e) =>
                                        form.setData('amount', e.target.value)
                                    }
                                    error={form.errors.amount}
                                    hint="Applies to fees issued after the change. Fees already issued keep their amount."
                                    required
                                />
                                <Input
                                    label="Note (optional)"
                                    value={form.data.note}
                                    maxLength={500}
                                    onChange={(e) =>
                                        form.setData('note', e.target.value)
                                    }
                                    error={form.errors.note}
                                />
                                <Input
                                    label="Your Password"
                                    type="password"
                                    autoComplete="current-password"
                                    value={form.data.current_password}
                                    onChange={(e) =>
                                        form.setData(
                                            'current_password',
                                            e.target.value,
                                        )
                                    }
                                    error={form.errors.current_password}
                                    required
                                />
                                <div className="flex justify-end border-t border-sage/70 pt-4">
                                    <Button
                                        type="submit"
                                        disabled={form.processing}
                                        leftIcon={<Save className="h-4 w-4" />}
                                    >
                                        Save Fee
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </form>
                </div>

                <div className="space-y-3">
                    <h2 className="text-base font-semibold text-brand">
                        Fee change history
                    </h2>
                    {feeHistory.length > 0 ? (
                        <Table
                            headers={[
                                'Changed on',
                                'Changed by',
                                'Previous',
                                'New',
                                'Note',
                            ]}
                        >
                            {feeHistory.map((change) => (
                                <TableRow key={change.id}>
                                    <TableCell className="text-sm">
                                        {formatDate(change.changedAt)}
                                    </TableCell>
                                    <TableCell className="text-sm">
                                        {change.changedBy ?? 'System'}
                                    </TableCell>
                                    <TableCell>
                                        {formatCurrency(
                                            change.oldAmountCents / 100,
                                        )}
                                    </TableCell>
                                    <TableCell className="font-medium">
                                        {formatCurrency(
                                            change.newAmountCents / 100,
                                        )}
                                    </TableCell>
                                    <TableCell className="text-sm text-ink/60">
                                        {change.note ?? '—'}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </Table>
                    ) : (
                        <Card>
                            <CardContent className="py-8 text-sm text-ink/60">
                                No changes have been made yet.
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>
        </AdminPage>
    );
}
