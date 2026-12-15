import { AlertCircle, Clock, DollarSign } from 'lucide-react';
import { ReportShell } from '@/components/snn/report-shell';

export default function OutstandingReportPage() {
    return (
        <ReportShell
            url="/admin/reports/outstanding"
            title="Outstanding Contributions Report"
            description="Members with outstanding or overdue contributions"
            cards={[
                { icon: AlertCircle, accent: 'warning' },
                { icon: Clock, accent: 'error' },
                { icon: DollarSign, accent: 'error' },
            ]}
        />
    );
}
