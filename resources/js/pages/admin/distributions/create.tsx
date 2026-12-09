import { Save } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select, Textarea } from '@/components/snn/input';
import { useRouter } from '@/components/snn/navigation';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import type { FundDistribution } from '@/lib/types';
import { generateId, formatCurrency } from '@/lib/utils';

export default function CreateDistributionPage() {
    const router = useRouter();
    const { user } = useAuth();
    const { data, dispatch } = useStore();
    const toast = useToast();
    const [form, setForm] = useState({
        campaignId: '',
        recipientName: '',
        recipientRelationship: '',
        paymentReference: '',
        adminNotes: '',
    });

    const campaign = data.campaigns.find((c) => c.id === form.campaignId);
    const contributions = campaign
        ? data.contributions.filter(
              (c) => c.campaignId === campaign.id && c.status === 'paid',
          )
        : [];
    const verifiedCount = contributions.length;
    const totalCollected = verifiedCount * (campaign?.requiredAmount ?? 0);
    const adminFee =
        verifiedCount * data.settings.administrativeFeePerContribution;
    const distributionAmount = totalCollected - adminFee;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!form.campaignId || !form.recipientName) {
            toast.error('Please complete required fields');

            return;
        }

        const now = new Date().toISOString();
        const newDist: FundDistribution = {
            id: generateId('fd'),
            campaignId: form.campaignId,
            recipientName: form.recipientName,
            recipientRelationship: form.recipientRelationship,
            totalExpected:
                (campaign?.expectedContributors ?? 0) *
                (campaign?.requiredAmount ?? 0),
            totalCollected,
            verifiedContributions: verifiedCount,
            administrativeFee: adminFee,
            distributionAmount,
            distributedAmount: distributionAmount,
            remainingBalance: 0,
            distributionDate: now,
            paymentReference: form.paymentReference || `DIST-${Date.now()}`,
            adminNotes: form.adminNotes,
            status: 'distributed',
        };
        dispatch({ type: 'ADD_DISTRIBUTION', distribution: newDist });
        dispatch({
            type: 'ADD_ADMIN_ACTIVITY',
            activity: {
                id: generateId('aa'),
                adminId: user!.id,
                adminName: user!.name,
                action: 'Recorded fund distribution',
                target: `${form.recipientName} — ${formatCurrency(distributionAmount)}`,
                timestamp: now,
            },
        });
        toast.success(
            'Distribution recorded',
            `${formatCurrency(distributionAmount)} distributed to ${form.recipientName}.`,
        );
        router.push(`/admin/distributions/${newDist.id}`);
    };

    return (
        <AdminPage
            title="Record Distribution"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Distributions', href: '/admin/distributions' },
                { label: 'Record' },
            ]}
        >
            <div className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Distribution Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <Select
                                label="Campaign"
                                required
                                value={form.campaignId}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        campaignId: e.target.value,
                                    })
                                }
                            >
                                <option value="">Select campaign...</option>
                                {data.campaigns
                                    .filter(
                                        (c) =>
                                            c.status === 'completed' ||
                                            c.status === 'active',
                                    )
                                    .map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.title}
                                        </option>
                                    ))}
                            </Select>
                            <Input
                                label="Recipient Name"
                                required
                                value={form.recipientName}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        recipientName: e.target.value,
                                    })
                                }
                            />
                            <Input
                                label="Recipient Relationship"
                                value={form.recipientRelationship}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        recipientRelationship: e.target.value,
                                    })
                                }
                                placeholder="e.g. Son of deceased"
                            />
                            <Input
                                label="Payment Reference"
                                value={form.paymentReference}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        paymentReference: e.target.value,
                                    })
                                }
                                placeholder="Auto-generated if left blank"
                            />
                            <Textarea
                                label="Admin Notes"
                                rows={3}
                                value={form.adminNotes}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        adminNotes: e.target.value,
                                    })
                                }
                            />
                            {campaign && (
                                <div className="space-y-2 rounded-md bg-sage/40 p-4 text-sm">
                                    <p className="font-semibold text-brand">
                                        Distribution Summary
                                    </p>
                                    <div className="flex justify-between">
                                        <span className="text-ink/60">
                                            Verified Contributions
                                        </span>
                                        <span>{verifiedCount}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-ink/60">
                                            Total Collected
                                        </span>
                                        <span>
                                            {formatCurrency(totalCollected)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-ink/60">
                                            Administrative Fee
                                        </span>
                                        <span>{formatCurrency(adminFee)}</span>
                                    </div>
                                    <div className="flex justify-between border-t border-sage pt-2">
                                        <span className="font-semibold">
                                            Distribution Amount
                                        </span>
                                        <span className="font-bold text-brand">
                                            {formatCurrency(distributionAmount)}
                                        </span>
                                    </div>
                                </div>
                            )}
                            <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        router.push('/admin/distributions')
                                    }
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    leftIcon={<Save className="h-4 w-4" />}
                                >
                                    Record Distribution
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
