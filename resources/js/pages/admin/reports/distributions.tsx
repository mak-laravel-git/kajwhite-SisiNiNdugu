import {
    CheckCircle2,
    Clock,
    DollarSign,
    Receipt,
    TrendingUp,
} from 'lucide-react';
import { ReportShell } from '@/components/snn/report-shell';

export default function DistributionsReportPage() {
    return (
        <ReportShell
            url="/admin/reports/distributions"
            title="Fund Distribution Report"
            description="Distribution and reconciliation summary"
            cards={[
                { icon: TrendingUp, accent: 'brand' },
                { icon: CheckCircle2, accent: 'success' },
                { icon: Clock, accent: 'warning' },
                { icon: DollarSign, accent: 'success' },
                { icon: Receipt, accent: 'gold' },
            ]}
        />
    );
}
