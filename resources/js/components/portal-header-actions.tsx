import { Link, usePage } from '@inertiajs/react';
import { Bell, Globe } from 'lucide-react';
import { StatusBadge } from '@/components/snn/badge';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import { membershipStatusLabel } from '@/lib/utils';

/** Right-hand header controls for the member / admin portals. */
export function PortalHeaderActions() {
    const { portal } = usePage<{ portal?: 'admin' | 'member' | null }>().props;
    const { user, personas, loginAs } = useAuth();
    const { data } = useStore();

    if (!portal || !user) {
        return null;
    }

    const member = user.memberId
        ? data.members.find((m) => m.id === user.memberId)
        : null;
    const unread = data.notifications.filter(
        (n) => n.userId === user.id && !n.read,
    ).length;

    return (
        <div className="ml-auto flex items-center gap-2">
            {portal === 'member' && member && (
                <>
                    <span className="hidden text-sm text-ink/60 lg:inline">
                        Welcome back,{' '}
                        <span className="font-semibold text-brand">
                            {member.fullName}
                        </span>
                    </span>
                    <StatusBadge
                        status={member.status}
                        labelMap={membershipStatusLabel}
                        className="hidden sm:inline-flex"
                    />
                    <Select value={user.id} onValueChange={loginAs}>
                        <SelectTrigger
                            size="sm"
                            className="w-44"
                            aria-label="Preview member state (demo data)"
                        >
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {personas.map((p) => (
                                <SelectItem key={p.id} value={p.id}>
                                    {p.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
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
                aria-label="Notifications"
            >
                <Link href={`/${portal}/notifications`}>
                    <Bell className="size-5" />
                    {unread > 0 && (
                        <span className="absolute top-0.5 right-0.5 min-w-4 rounded-full bg-error px-1 py-0.5 text-center text-[9px] font-bold text-white">
                            {unread}
                        </span>
                    )}
                </Link>
            </Button>
        </div>
    );
}
