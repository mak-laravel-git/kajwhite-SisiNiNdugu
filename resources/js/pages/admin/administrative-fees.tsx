import { DollarSign, Receipt, TrendingUp } from 'lucide-react';
import React, { useMemo } from 'react';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import { StatCard } from '@/components/snn/stat-card';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';

export default function AdministrativeFeesPage() {
    const { data } = useStore();
    const paidContributions = data.contributions.filter(
        (c) => c.status === 'paid',
    );
    const totalFees =
        paidContributions.length *
        data.settings.administrativeFeePerContribution;
    const feesByCampaign = useMemo(() => {
        return data.campaigns
            .map((c) => {
                const paid = data.contributions.filter(
                    (ct) => ct.campaignId === c.id && ct.status === 'paid',
                ).length;

                return {
                    campaign: c,
                    paidCount: paid,
                    fee: paid * data.settings.administrativeFeePerContribution,
                };
            })
            .filter((row) => row.paidCount > 0);
    }, [data.campaigns, data.contributions, data.settings]);

    return (
        <AdminPage
            title="Administrative Fees"
            description="$1 per verified contribution, paid by fund recipient"
        >
            <div className="mb-6 grid grid-cols-3 gap-4">
                <StatCard
                    label="Total Fees"
                    value={formatCurrency(totalFees)}
                    icon={DollarSign}
                    accent="success"
                />
                <StatCard
                    label="Verified Contributions"
                    value={paidContributions.length.toString()}
                    icon={Receipt}
                    accent="brand"
                />
                <StatCard
                    label="Fee Rate"
                    value={`$${data.settings.administrativeFeePerContribution}`}
                    icon={TrendingUp}
                    accent="info"
                    hint="per contribution"
                />
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Fees by Campaign</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table
                        headers={[
                            'Campaign',
                            'Verified Contributions',
                            'Administrative Fee',
                            'Settlement',
                        ]}
                    >
                        {feesByCampaign.map((row) => (
                            <TableRow key={row.campaign.id}>
                                <TableCell className="text-sm font-medium text-brand">
                                    {row.campaign.title}
                                </TableCell>
                                <TableCell>{row.paidCount}</TableCell>
                                <TableCell className="font-medium">
                                    {formatCurrency(row.fee)}
                                </TableCell>
                                <TableCell className="text-xs text-ink/60 capitalize">
                                    {data.settings.feeSettlement.replace(
                                        /_/g,
                                        ' ',
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                    </Table>
                </CardContent>
            </Card>
            <Card className="mt-4 bg-sage/40">
                <CardContent>
                    <p className="text-xs text-ink/70">
                        <strong>Example:</strong> If 250 members contribute $20
                        each, total collected = $5,000. Administrative fee = 250
                        × $1 = $250. Net distribution = $4,750 (if deducted from
                        collected funds). The fee is the responsibility of the
                        bereavement fund recipient, not the contributing
                        members.
                    </p>
                </CardContent>
            </Card>
        </AdminPage>
    );
}
