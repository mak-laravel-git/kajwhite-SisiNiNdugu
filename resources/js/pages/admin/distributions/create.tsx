import { useForm, usePage } from '@inertiajs/react';
import { Save } from 'lucide-react';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select, Textarea } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { formatCurrency } from '@/lib/utils';

type CampaignOption = {
    id: string;
    title: string;
    recipientName: string | null;
    recipientRelationship: string | null;
    verifiedContributionsCount: number;
    totalCollectedCents: number;
    administrativeFeeCents: number;
    distributionAmountCents: number;
    feeSettlement: string;
};

type Props = {
    campaigns: CampaignOption[];
    feePerContributionCents: number;
};

type FormData = {
    campaignId: string;
    recipientName: string;
    recipientRelationship: string;
    feeSettlement: string;
    paymentReference: string;
    distributionDate: string;
    adminNotes: string;
    recipientVisible: boolean;
};

export default function CreateDistributionPage() {
    const { campaigns, feePerContributionCents } = usePage<Props>().props;
    const form = useForm<FormData>({
        campaignId: '',
        recipientName: '',
        recipientRelationship: '',
        feeSettlement: 'deducted_from_funds',
        paymentReference: '',
        distributionDate: new Date().toISOString().slice(0, 10),
        adminNotes: '',
        recipientVisible: true,
    });

    const selected = campaigns.find((c) => c.id === form.data.campaignId);
    const verifiedCount = selected?.verifiedContributionsCount ?? 0;
    const collected = selected?.totalCollectedCents ?? 0;
    const fee =
        form.data.feeSettlement === 'deducted_from_funds' ||
        form.data.feeSettlement === 'paid_separately'
            ? verifiedCount * feePerContributionCents
            : 0;
    const distributionAmount =
        form.data.feeSettlement === 'deducted_from_funds'
            ? Math.max(0, collected - fee)
            : collected;

    const onCampaignChange = (campaignId: string) => {
        const campaign = campaigns.find((c) => c.id === campaignId);
        form.setData({
            ...form.data,
            campaignId,
            recipientName: campaign?.recipientName ?? '',
            recipientRelationship: campaign?.recipientRelationship ?? '',
        });
    };

    const onSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        form.post('/admin/distributions');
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
                        <form onSubmit={onSubmit} className="space-y-4">
                            <Select
                                label="Campaign"
                                required
                                value={form.data.campaignId}
                                onChange={(e) =>
                                    onCampaignChange(e.target.value)
                                }
                                error={form.errors.campaignId}
                            >
                                <option value="">Select campaign...</option>
                                {campaigns.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.title}
                                    </option>
                                ))}
                            </Select>
                            {campaigns.length === 0 && (
                                <p className="text-sm text-ink/60">
                                    No eligible campaigns. Publish/close a
                                    campaign that does not already have a
                                    distribution.
                                </p>
                            )}
                            <Input
                                label="Recipient Name"
                                required
                                value={form.data.recipientName}
                                onChange={(e) =>
                                    form.setData(
                                        'recipientName',
                                        e.target.value,
                                    )
                                }
                                error={form.errors.recipientName}
                            />
                            <Input
                                label="Recipient Relationship"
                                value={form.data.recipientRelationship}
                                onChange={(e) =>
                                    form.setData(
                                        'recipientRelationship',
                                        e.target.value,
                                    )
                                }
                                error={form.errors.recipientRelationship}
                                placeholder="e.g. Next of kin"
                            />
                            <Select
                                label="Fee settlement"
                                required
                                value={form.data.feeSettlement}
                                onChange={(e) =>
                                    form.setData(
                                        'feeSettlement',
                                        e.target.value,
                                    )
                                }
                                error={form.errors.feeSettlement}
                            >
                                <option value="deducted_from_funds">
                                    Deducted from funds
                                </option>
                                <option value="paid_separately">
                                    Paid separately
                                </option>
                            </Select>
                            <Input
                                label="Payment Reference"
                                value={form.data.paymentReference}
                                onChange={(e) =>
                                    form.setData(
                                        'paymentReference',
                                        e.target.value,
                                    )
                                }
                                error={form.errors.paymentReference}
                                placeholder="Zelle / transfer reference"
                            />
                            <Input
                                label="Distribution date"
                                type="date"
                                value={form.data.distributionDate}
                                onChange={(e) =>
                                    form.setData(
                                        'distributionDate',
                                        e.target.value,
                                    )
                                }
                                error={form.errors.distributionDate}
                            />
                            <Textarea
                                label="Admin Notes"
                                rows={3}
                                value={form.data.adminNotes}
                                onChange={(e) =>
                                    form.setData('adminNotes', e.target.value)
                                }
                                error={form.errors.adminNotes}
                            />
                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={form.data.recipientVisible}
                                    onChange={(e) =>
                                        form.setData(
                                            'recipientVisible',
                                            e.target.checked,
                                        )
                                    }
                                />
                                Visible to bereaved member
                            </label>
                            {selected && (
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
                                            {formatCurrency(collected / 100)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-ink/60">
                                            Administrative Fee
                                        </span>
                                        <span>
                                            {formatCurrency(fee / 100)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between border-t border-sage pt-2">
                                        <span className="font-semibold">
                                            Distribution Amount
                                        </span>
                                        <span className="font-bold text-brand">
                                            {formatCurrency(
                                                distributionAmount / 100,
                                            )}
                                        </span>
                                    </div>
                                </div>
                            )}
                            <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                                <ButtonLink
                                    href="/admin/distributions"
                                    variant="outline"
                                >
                                    Cancel
                                </ButtonLink>
                                <Button
                                    type="submit"
                                    disabled={
                                        form.processing || !form.data.campaignId
                                    }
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
