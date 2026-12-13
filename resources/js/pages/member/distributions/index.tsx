import { usePage } from '@inertiajs/react';
import { DollarSign } from 'lucide-react';
import { StatusBadge } from '@/components/snn/badge';
import { Card } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import Link from '@/components/snn/link';
import { MemberPage } from '@/components/snn/page';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import {
    distributionStatusLabel,
    formatCurrency,
    formatDate,
} from '@/lib/utils';

type DistributionItem = {
    id: string;
    campaignId: string;
    campaignTitle: string;
    totalCollectedCents: number;
    administrativeFeeCents: number;
    distributionAmountCents: number;
    status: string;
    distributionDate: string | null;
};

type Props = {
    distributions: DistributionItem[];
};

export default function MemberDistributionsPage() {
    const { distributions } = usePage<Props>().props;

    return (
        <MemberPage
            title="Fund Distributions"
            description="Bereavement funds related to your claim"
        >
            {distributions.length > 0 ? (
                <Table
                    headers={[
                        'Campaign',
                        'Collected',
                        'Admin Fee',
                        'Distribution',
                        'Status',
                        'Date',
                        '',
                    ]}
                >
                    {distributions.map((d) => (
                        <TableRow key={d.id}>
                            <TableCell className="text-sm">
                                <Link
                                    href={`/member/campaigns/${d.campaignId}`}
                                    className="text-brand hover:underline"
                                >
                                    {d.campaignTitle}
                                </Link>
                            </TableCell>
                            <TableCell className="text-sm">
                                {formatCurrency(d.totalCollectedCents / 100)}
                            </TableCell>
                            <TableCell className="text-sm">
                                {formatCurrency(
                                    d.administrativeFeeCents / 100,
                                )}
                            </TableCell>
                            <TableCell className="font-medium">
                                {formatCurrency(
                                    d.distributionAmountCents / 100,
                                )}
                            </TableCell>
                            <TableCell>
                                <StatusBadge
                                    status={d.status}
                                    labelMap={distributionStatusLabel}
                                />
                            </TableCell>
                            <TableCell className="text-xs text-ink/60">
                                {formatDate(d.distributionDate)}
                            </TableCell>
                            <TableCell>
                                <Link
                                    href={`/member/distributions/${d.id}`}
                                    className="text-xs text-brand hover:underline"
                                >
                                    View
                                </Link>
                            </TableCell>
                        </TableRow>
                    ))}
                </Table>
            ) : (
                <Card>
                    <EmptyState
                        icon={<DollarSign className="h-6 w-6" />}
                        title="No distributions yet"
                        description="Bereavement funds distributed for your claim will appear here when an administrator records them and leaves visibility on."
                    />
                </Card>
            )}
        </MemberPage>
    );
}
