"use client";

import React, { useMemo } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { MemberPage } from "@/components/member/MemberPage";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";
import Link from "next/link";

export default function NotificationsPage() {
  const { user } = useAuth();
  const { data, dispatch } = useStore();
  const notifications = useMemo(() => {
    if (!user) return [];
    return data.notifications.filter((n) => n.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [data.notifications, user]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () => {
    if (!user) return;
    dispatch({ type: "MARK_ALL_NOTIFICATIONS_READ", userId: user.id });
  };

  const markRead = (id: string) => {
    dispatch({ type: "MARK_NOTIFICATION_READ", id });
  };

  return (
    <MemberPage
      title="Notifications"
      description={`${unreadCount} unread of ${notifications.length} total`}
      actions={unreadCount > 0 ? <Button size="sm" variant="outline" onClick={markAllRead} leftIcon={<CheckCheck className="h-4 w-4" />}>Mark all as read</Button> : undefined}
    >
      {notifications.length > 0 ? (
        <div className="space-y-2">
          {notifications.map((n) => (
            <Card key={n.id} className={n.read ? "opacity-70" : "border-l-4 border-l-brand"}>
              <CardContent className="flex items-start gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${n.read ? "bg-sage" : "bg-brand/10"}`}>
                  <Bell className={`h-4 w-4 ${n.read ? "text-ink/40" : "text-brand"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className={`text-sm font-medium ${n.read ? "text-ink/70" : "text-brand"}`}>{n.title}</p>
                      <p className="text-xs text-ink/60 mt-0.5">{n.message}</p>
                      <p className="text-[10px] text-ink/40 mt-1">{formatDateTime(n.createdAt)}</p>
                    </div>
                    {!n.read && (
                      <button onClick={() => markRead(n.id)} className="text-xs text-brand hover:underline flex-shrink-0">Mark read</button>
                    )}
                  </div>
                  {n.link && (
                    <Link href={n.link} className="inline-block mt-1.5 text-xs text-brand font-medium hover:underline">View →</Link>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card><EmptyState icon={<Bell className="h-6 w-6" />} title="No notifications" description="You're all caught up." /></Card>
      )}
    </MemberPage>
  );
}
