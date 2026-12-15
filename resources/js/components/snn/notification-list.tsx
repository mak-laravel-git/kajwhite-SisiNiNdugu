import { router, usePage } from '@inertiajs/react';
import { Bell, CheckCheck } from 'lucide-react';
import type { ComponentType } from 'react';
import { Button } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Select } from '@/components/snn/input';
import type { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { useListFilters } from '@/hooks/use-list-filters';
import type { PageMeta } from '@/lib/types';
import { formatDateTime } from '@/lib/utils';

export type PortalNotification = {
    id: string;
    category: string;
    title: string;
    message: string;
    url: string | null;
    read: boolean;
    createdAt: string;
};

type Props = {
    notifications: PortalNotification[];
    pagination: PageMeta;
    filters: { status: string; category: string };
    unreadNotificationsCount: number;
};

const CATEGORIES = [
    { value: 'all', label: 'All types' },
    { value: 'membership', label: 'Membership' },
    { value: 'payments', label: 'Payments' },
    { value: 'campaigns', label: 'Campaigns & announcements' },
    { value: 'claims', label: 'Claims' },
    { value: 'general', label: 'General' },
];

/** The signed-in user's notifications, for the admin and member portals. */
export function NotificationList({
    page: Page,
    url,
}: {
    page: ComponentType<Parameters<typeof AdminPage>[0]>;
    url: string;
}) {
    const { notifications, pagination, filters, unreadNotificationsCount } =
        usePage<Props>().props;
    const { values, update, goToPage } = useListFilters(url, filters);

    const markRead = (id: string, open = false) => {
        router.post(`${url}/${id}/read`, open ? { open: true } : {}, {
            preserveScroll: true,
        });
    };

    const markAllRead = () => {
        router.post(`${url}/read-all`, {}, { preserveScroll: true });
    };

    return (
        <Page
            title="Notifications"
            description={`${unreadNotificationsCount} unread`}
            actions={
                unreadNotificationsCount > 0 ? (
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={markAllRead}
                        leftIcon={<CheckCheck className="h-4 w-4" />}
                    >
                        Mark all as read
                    </Button>
                ) : undefined
            }
        >
            <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:max-w-xl">
                <Select
                    label="Show"
                    value={values.status}
                    onChange={(e) => update('status', e.target.value)}
                >
                    <option value="all">All notifications</option>
                    <option value="unread">Unread</option>
                    <option value="read">Read</option>
                </Select>
                <Select
                    label="Type"
                    value={values.category}
                    onChange={(e) => update('category', e.target.value)}
                >
                    {CATEGORIES.map((category) => (
                        <option key={category.value} value={category.value}>
                            {category.label}
                        </option>
                    ))}
                </Select>
            </div>

            {notifications.length > 0 ? (
                <div className="space-y-2">
                    {notifications.map((n) => (
                        <Card
                            key={n.id}
                            className={
                                n.read
                                    ? 'opacity-70'
                                    : 'border-l-4 border-l-brand'
                            }
                        >
                            <CardContent className="flex items-start gap-3">
                                <div
                                    className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg ${n.read ? 'bg-sage' : 'bg-brand/10'}`}
                                >
                                    <Bell
                                        className={`h-4 w-4 ${n.read ? 'text-ink/40' : 'text-brand'}`}
                                    />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p
                                                className={`text-sm font-medium break-words ${n.read ? 'text-ink/70' : 'text-brand'}`}
                                            >
                                                {n.title}
                                            </p>
                                            <p className="mt-0.5 text-xs break-words whitespace-pre-line text-ink/60">
                                                {n.message}
                                            </p>
                                            <p className="mt-1 text-[10px] text-ink/40">
                                                {formatDateTime(n.createdAt)}
                                            </p>
                                        </div>
                                        {!n.read && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-auto flex-shrink-0 px-2 py-1 text-xs"
                                                onClick={() => markRead(n.id)}
                                            >
                                                Mark read
                                            </Button>
                                        )}
                                    </div>
                                    {n.url && (
                                        <button
                                            type="button"
                                            className="mt-1.5 inline-block cursor-pointer text-xs font-medium text-brand hover:underline"
                                            onClick={() => markRead(n.id, true)}
                                        >
                                            View →
                                        </button>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : (
                <Card>
                    <EmptyState
                        icon={<Bell className="h-6 w-6" />}
                        title="No notifications"
                        description={
                            filters.status === 'all' &&
                            filters.category === 'all'
                                ? "You're all caught up."
                                : 'Nothing matches these filters.'
                        }
                    />
                </Card>
            )}

            <Pagination
                currentPage={pagination.currentPage}
                totalPages={pagination.lastPage}
                totalItems={pagination.total}
                pageSize={pagination.perPage}
                onPageChange={goToPage}
            />
        </Page>
    );
}
