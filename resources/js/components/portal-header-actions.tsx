import { Link, router, usePage } from '@inertiajs/react';
import { useEchoNotification } from '@laravel/echo-react';
import { Bell, Globe } from 'lucide-react';
import { ErrorBoundary } from 'react-error-boundary';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/snn/badge';
import { Button } from '@/components/ui/button';
import { membershipStatusLabel } from '@/lib/utils';

type Props = {
    portal?: 'admin' | 'member' | null;
    auth: { user: { id: number; name: string } | null };
    membershipStatus: string | null;
    eligibilityStatus: string | null;
    unreadNotificationsCount: number;
};

/**
 * Listens on the signed-in user's private channel, so the bell and the
 * notification lists update without a reload.
 */
function LiveNotifications({ userId }: { userId: number }) {
    useEchoNotification<{ title: string }>(
        `App.Models.User.${userId}`,
        (notification) => {
            toast.info(notification.title);
            router.reload({
                only: [
                    'unreadNotificationsCount',
                    'notifications',
                    'pagination',
                    'recentNotifications',
                ],
            });
        },
    );

    return null;
}

/** Right-hand header controls for the member / admin portals. */
export function PortalHeaderActions() {
    const {
        portal,
        auth,
        membershipStatus,
        eligibilityStatus,
        unreadNotificationsCount: unread,
    } = usePage<Props>().props;

    if (!portal || !auth.user) {
        return null;
    }

    // An approved member is better described by where they stand.
    const status =
        membershipStatus === 'approved' &&
        eligibilityStatus &&
        eligibilityStatus !== 'none'
            ? eligibilityStatus
            : membershipStatus;

    return (
        <div className="ml-auto flex items-center gap-2">
            {import.meta.env.VITE_REVERB_APP_KEY && (
                <ErrorBoundary fallback={null}>
                    <LiveNotifications
                        key={auth.user.id}
                        userId={auth.user.id}
                    />
                </ErrorBoundary>
            )}
            {portal === 'member' && (
                <>
                    <span className="hidden text-sm text-ink/60 lg:inline">
                        Welcome back,{' '}
                        <span className="font-semibold text-brand">
                            {auth.user.name}
                        </span>
                    </span>
                    {status && (
                        <StatusBadge
                            status={status}
                            labelMap={membershipStatusLabel}
                            className="hidden sm:inline-flex"
                        />
                    )}
                </>
            )}
            <Button asChild variant="outline" size="sm">
                <Link href="/" aria-label="View public website">
                    <Globe className="size-4" />
                    <span className="hidden sm:inline">View Site</span>
                </Link>
            </Button>
            <Button
                asChild
                variant="ghost"
                size="icon"
                className="relative"
                aria-label={`Notifications (${unread} unread)`}
            >
                <Link href={`/${portal}/notifications`}>
                    <Bell className="size-5" />
                    {unread > 0 && (
                        <span className="absolute top-0.5 right-0.5 min-w-4 rounded-full bg-error px-1 py-0.5 text-center text-[9px] font-bold text-white">
                            {unread > 99 ? '99+' : unread}
                        </span>
                    )}
                </Link>
            </Button>
        </div>
    );
}
