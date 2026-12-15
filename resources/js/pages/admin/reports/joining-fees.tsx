import { CheckCircle2, Clock, DollarSign } from 'lucide-react';
import { ReportShell } from '@/components/snn/report-shell';

export default function JoiningFeesReportPage() {
    return (
        <ReportShell
            url="/admin/reports/joining-fees"
            title="Joining Fee Report"
            description="Joining fee collection status"
            cards={[
                { icon: DollarSign, accent: 'brand' },
                { icon: CheckCircle2, accent: 'success' },
                { icon: Clock, accent: 'warning' },
                { icon: DollarSign, accent: 'success' },
            ]}
        />
    );
}
