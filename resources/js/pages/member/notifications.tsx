import { NotificationList } from '@/components/snn/notification-list';
import { MemberPage } from '@/components/snn/page';

export default function NotificationsPage() {
    return <NotificationList page={MemberPage} url="/member/notifications" />;
}
