import { NotificationList } from '@/components/snn/notification-list';
import { AdminPage } from '@/components/snn/page';

export default function AdminNotificationsPage() {
    return <NotificationList page={AdminPage} url="/admin/notifications" />;
}
