import { Clock, UserCheck, UserX, Users } from 'lucide-react';
import { ReportShell } from '@/components/snn/report-shell';

export default function MembersReportPage() {
    return (
        <ReportShell
            url="/admin/reports/members"
            title="Membership Report"
            description="Membership records and status"
            cards={[
                { icon: Users, accent: 'brand' },
                { icon: UserCheck, accent: 'success' },
                { icon: Clock, accent: 'info' },
                { icon: UserX, accent: 'error' },
            ]}
        />
    );
}
