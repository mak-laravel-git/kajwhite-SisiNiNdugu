"use client";

import React, { useMemo } from "react";
import { MemberPage } from "@/components/member/MemberPage";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { Megaphone, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function MemberAnnouncementsPage() {
  const { data } = useStore();
  const announcements = useMemo(() => data.announcements.filter((a) => a.status === "published").sort((a, b) => b.publicationDate.localeCompare(a.publicationDate)), [data.announcements]);

  return (
    <MemberPage title="Announcements" description="Death announcements from our community">
      {announcements.length > 0 ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {announcements.map((a) => (
            <Card key={a.id} className="hover:shadow-md transition-shadow">
              <CardContent>
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-full bg-sage flex items-center justify-center text-brand font-semibold text-xl flex-shrink-0">
                    {a.deceasedName.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-ink/60 mb-1">{formatDate(a.publicationDate)}</p>
                    <Link href={`/member/announcements/${a.id}`}>
                      <h3 className="font-semibold text-brand text-sm hover:underline mb-1">{a.title}</h3>
                    </Link>
                    <p className="text-xs text-ink/70 line-clamp-2">{a.description}</p>
                    <Link href={`/member/announcements/${a.id}`} className="inline-flex items-center gap-1 text-xs text-brand font-medium mt-2 hover:gap-2 transition-all">
                      Read more <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card><EmptyState icon={<Megaphone className="h-6 w-6" />} title="No announcements" description="Announcements will appear here when published." /></Card>
      )}
    </MemberPage>
  );
}
