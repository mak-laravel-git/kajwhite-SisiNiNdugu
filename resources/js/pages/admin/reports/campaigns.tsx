import { Megaphone, CheckCircle2, Clock, DollarSign } from 'lucide-react';
import React, { useMemo } from 'react';
import { ReportShell } from '@/components/snn/report-shell';
import { useStore } from '@/lib/store';
import { formatCurrency, formatDate, campaignStatusLabel } from '@/lib/utils';

export default function CampaignsReportPage() {
    const { data } = useStore();
    const total = data.campaigns.length;
    const active = data.campaigns.filter((c) => c.status === 'active').length;
    const completed = data.campaigns.filter(
        (c) => c.status === 'completed',
    ).length;
    const totalCollected = data.contributions
        .filter((c) => c.status === 'paid')
        .reduce((s, c) => s + c.requiredAmount, 0);

    const rows = useMemo(
        () =>
            data.campaigns.map((c) => {
                const paid = data.contributions.filter(
                    (ct) => ct.campaignId === c.id && ct.status === 'paid',
                ).length;
                const collected = paid * c.requiredAmount;

                return [
                    c.title,
                    c.deceasedName,
                    formatCurrency(c.requiredAmount),
                    `${paid}/${c.expectedContributors}`,
                    formatCurrency(collected),
                    campaignStatusLabel[c.status],
                    formatDate(c.announcementDate),
                ];
            }),
        [data.campaigns, data.contributions],
    );

    return (
        <ReportShell
            title="Campaign Report"
            description="Campaign performance summary"
            stats={[
                { label: 'Total Campaigns', value: total, icon: Megaphone },
                { label: 'Active', value: active, icon: Clock, accent: 'info' },
                {
                    label: 'Completed',
                    value: completed,
                    icon: CheckCircle2,
                    accent: 'success',
                },
                {
                    label: 'Total Collected',
                    value: formatCurrency(totalCollected),
                    icon: DollarSign,
                    accent: 'success',
                },
            ]}
            tableHeaders={[
                'Campaign',
                'Deceased',
                'Required',
                'Contributors',
                'Collected',
                'Status',
                'Announced',
            ]}
            tableRows={rows}
        />
    );
}
