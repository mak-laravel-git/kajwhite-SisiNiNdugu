import { usePage } from '@inertiajs/react';
import { AlertCircle, Clock, DollarSign } from 'lucide-react';
import { ReportShell } from '@/components/snn/report-shell';
import { formatCurrency, formatDate } from '@/lib/utils';

type Row = {
    memberName: string;
    campaignTitle: string;
    amountCents: number;
    statusLabel: string;
    dueAt: string | null;
    daysOverdue: number;
};

type Props = {
    rows: Row[];
    summary: { records: number; overdue: number; totalCents: number };
};

export default function OutstandingReportPage() {
    const { rows, summary } = usePage<Props>().props;

    return (
        <ReportShell
            title="Outstanding Contributions Report"
            description="Members with outstanding or overdue contributions"
            stats={[
                {
                    label: 'Outstanding',
                    value: summary.records,
                    icon: AlertCircle,
                    accent: 'warning',
                },
                {
                    label: 'Overdue',
                    value: summary.overdue,
                    icon: Clock,
                    accent: 'error',
                },
                {
                    label: 'Total Amount',
                    value: formatCurrency(summary.totalCents / 100),
                    icon: DollarSign,
                    accent: 'error',
                },
            ]}
            tableHeaders={[
                'Member',
                'Campaign',
                'Required',
                'Deadline',
                'Days Overdue',
                'Status',
            ]}
            tableRows={rows.map((row) => [
                row.memberName,
                row.campaignTitle,
                formatCurrency(row.amountCents / 100),
                formatDate(row.dueAt),
                row.daysOverdue > 0 ? `${row.daysOverdue} days` : '—',
                row.statusLabel,
            ])}
        />
    );
}
