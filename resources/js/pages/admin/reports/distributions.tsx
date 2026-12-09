import { DollarSign, CheckCircle2, Clock, TrendingUp } from 'lucide-react';
import React, { useMemo } from 'react';
import { ReportShell } from '@/components/snn/report-shell';
import { useStore } from '@/lib/store';
import {
    formatCurrency,
    formatDate,
    distributionStatusLabel,
} from '@/lib/utils';

export default function DistributionsReportPage() {
    const { data } = useStore();
    const total = data.distributions.length;
    const distributed = data.distributions.filter(
        (d) => d.status === 'distributed' || d.status === 'reconciled',
    ).length;
    const pending = data.distributions.filter(
        (d) => d.status === 'pending',
    ).length;
    const totalAmount = data.distributions
        .filter((d) => d.status === 'distributed' || d.status === 'reconciled')
        .reduce((s, d) => s + d.distributedAmount, 0);
    const totalFees = data.distributions.reduce(
        (s, d) => s + d.administrativeFee,
        0,
    );

    const rows = useMemo(
        () =>
            data.distributions.map((d) => {
                const c = data.campaigns.find((cp) => cp.id === d.campaignId);

                return [
                    c?.title ?? '—',
                    d.recipientName,
                    formatCurrency(d.totalCollected),
                    formatCurrency(d.administrativeFee),
                    formatCurrency(d.distributionAmount),
                    distributionStatusLabel[d.status],
                    formatDate(d.distributionDate),
                ];
            }),
        [data.distributions, data.campaigns],
    );

    return (
        <ReportShell
            title="Fund Distribution Report"
            description="Distribution and reconciliation summary"
            stats={[
                {
                    label: 'Total Distributions',
                    value: total,
                    icon: TrendingUp,
                },
                {
                    label: 'Distributed',
                    value: distributed,
                    icon: CheckCircle2,
                    accent: 'success',
                },
                {
                    label: 'Pending',
                    value: pending,
                    icon: Clock,
                    accent: 'warning',
                },
                {
                    label: 'Total Distributed',
                    value: formatCurrency(totalAmount),
                    icon: DollarSign,
                    accent: 'success',
                },
            ]}
            tableHeaders={[
                'Campaign',
                'Recipient',
                'Collected',
                'Admin Fee',
                'Distribution',
                'Status',
                'Date',
            ]}
            tableRows={rows}
        >
            <div className="mb-6 rounded-md bg-sage/40 p-4 text-sm">
                <p className="text-xs text-ink/60">
                    Total Administrative Fees Collected
                </p>
                <p className="text-xl font-bold text-brand">
                    {formatCurrency(totalFees)}
                </p>
            </div>
        </ReportShell>
    );
}
