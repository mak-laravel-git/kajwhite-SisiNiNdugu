import { Bell, CheckCheck } from 'lucide-react';
import React, { useMemo } from 'react';
import { Button } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import Link from '@/components/snn/link';
import { AdminPage } from '@/components/snn/page';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import { formatDateTime } from '@/lib/utils';

export default function AdminNotificationsPage() {
    const { user } = useAuth();
    const { data, dispatch } = useStore();
    const notifications = useMemo(
        () =>
            data.notifications
                .filter((n) => n.userId === user?.id)
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        [data.notifications, user],
    );
    const unreadCount = notifications.filter((n) => !n.read).length;

    return (
        <AdminPage
            title="Notifications"
            description={`${unreadCount} unread of ${notifications.length} total`}
            actions={
                unreadCount > 0 ? (
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                            dispatch({
                                type: 'MARK_ALL_NOTIFICATIONS_READ',
                                userId: user!.id,
                            })
                        }
                        leftIcon={<CheckCheck className="h-4 w-4" />}
                    >
                        Mark all read
                    </Button>
                ) : undefined
            }
        >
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
                                        <div>
                                            <p
                                                className={`text-sm font-medium ${n.read ? 'text-ink/70' : 'text-brand'}`}
                                            >
                                                {n.title}
                                            </p>
                                            <p className="mt-0.5 text-xs text-ink/60">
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
                                                onClick={() =>
                                                    dispatch({
                                                        type: 'MARK_NOTIFICATION_READ',
                                                        id: n.id,
                                                    })
                                                }
                                            >
                                                Mark read
                                            </Button>
                                        )}
                                    </div>
                                    {n.link && (
                                        <Link
                                            href={n.link}
                                            className="mt-1.5 inline-block text-xs font-medium text-brand hover:underline"
                                        >
                                            View →
                                        </Link>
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
                    />
                </Card>
            )}
        </AdminPage>
    );
}
