import { CheckCircle2, Clock, DollarSign, Megaphone } from 'lucide-react';
import { ReportShell } from '@/components/snn/report-shell';

export default function CampaignsReportPage() {
    return (
        <ReportShell
            url="/admin/reports/campaigns"
            title="Campaign Report"
            description="Campaign performance summary"
            cards={[
                { icon: Megaphone, accent: 'brand' },
                { icon: Clock, accent: 'info' },
                { icon: CheckCircle2, accent: 'success' },
                { icon: DollarSign, accent: 'success' },
            ]}
        />
    );
}
