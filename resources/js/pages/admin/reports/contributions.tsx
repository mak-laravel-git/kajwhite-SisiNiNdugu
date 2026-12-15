import { AlertCircle, CheckCircle2, Clock, Wallet } from 'lucide-react';
import { ReportShell } from '@/components/snn/report-shell';

export default function ContributionsReportPage() {
    return (
        <ReportShell
            url="/admin/reports/contributions"
            title="Contributions Report"
            description="Campaign contribution records"
            cards={[
                { icon: Wallet, accent: 'brand' },
                { icon: CheckCircle2, accent: 'success' },
                { icon: AlertCircle, accent: 'warning' },
                { icon: Clock, accent: 'info' },
            ]}
        />
    );
}
