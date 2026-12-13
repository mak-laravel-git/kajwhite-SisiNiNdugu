import { usePage } from '@inertiajs/react';
import { DollarSign, Receipt, TrendingUp } from 'lucide-react';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { AdminPage } from '@/components/snn/page';
import { StatCard } from '@/components/snn/stat-card';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { formatCurrency, formatDate } from '@/lib/utils';

type Item = {
    id: string;
    campaignTitle: string;
    verifiedContributionsCount: number;
    administrativeFeeCents: number;
    feeSettlement: string;
    status: string;
    distributionDate: string | null;
};

type Props = {
    items: Item[];
    feePerContributionCents: number;
    totalFeeCents: number;
};

export default function AdministrativeFeesPage() {
    const { items, feePerContributionCents, totalFeeCents } =
        usePage<Props>().props;
    const verifiedTotal = items.reduce(
        (sum, row) => sum + row.verifiedContributionsCount,
        0,
    );

    return (
        <AdminPage
            title="Administrative Fees"
            description="$1 per verified contribution, paid by fund recipient"
        >
            <div className="mb-6 grid grid-cols-3 gap-4">
                <StatCard
                    label="Total Fees"
                    value={formatCurrency(totalFeeCents / 100)}
                    icon={DollarSign}
                    accent="success"
                />
                <StatCard
                    label="Verified Contributions"
                    value={verifiedTotal.toString()}
                    icon={Receipt}
                    accent="brand"
                />
                <StatCard
                    label="Fee Rate"
                    value={formatCurrency(feePerContributionCents / 100)}
                    icon={TrendingUp}
                    accent="info"
                    hint="per contribution"
                />
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Fees by recorded distribution</CardTitle>
                </CardHeader>
                <CardContent>
                    {items.length > 0 ? (
                        <Table
                            headers={[
                                'Campaign',
                                'Verified Contributions',
                                'Administrative Fee',
                                'Settlement',
                                'Date',
                            ]}
                        >
                            {items.map((row) => (
                                <TableRow key={row.id}>
                                    <TableCell className="text-sm font-medium text-brand">
                                        {row.campaignTitle}
                                    </TableCell>
                                    <TableCell>
                                        {row.verifiedContributionsCount}
                                    </TableCell>
                                    <TableCell className="font-medium">
                                        {formatCurrency(
                                            row.administrativeFeeCents / 100,
                                        )}
                                    </TableCell>
                                    <TableCell className="text-xs text-ink/60 capitalize">
                                        {row.feeSettlement.replace(/_/g, ' ')}
                                    </TableCell>
                                    <TableCell className="text-xs text-ink/60">
                                        {formatDate(row.distributionDate)}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </Table>
                    ) : (
                        <EmptyState
                            title="No fee records yet"
                            description="Fees appear after a fund distribution is recorded for a campaign."
                        />
                    )}
                </CardContent>
            </Card>
            <Card className="mt-4 bg-sage/40">
                <CardContent>
                    <p className="text-xs text-ink/70">
                        Administrative fees are charged to the bereaved fund
                        recipient ($1 per verified contribution), not to
                        contributing members. Prefer deduction from collected
                        funds when feasible.
                    </p>
                </CardContent>
            </Card>
        </AdminPage>
    );
}
