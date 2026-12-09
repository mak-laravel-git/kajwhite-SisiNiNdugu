"use client";

import React from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/Card";
import { Calendar, ArrowRight } from "lucide-react";
import { formatDate } from "@/lib/utils";
import type { Announcement } from "@/lib/types";

export function AnnouncementCard({ announcement }: { announcement: Announcement }) {
  return (
    <Card className="flex flex-col h-full hover:shadow-md transition-shadow">
      <CardContent className="flex-1 flex flex-col">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-16 h-16 rounded-full bg-sage flex items-center justify-center text-brand font-semibold text-xl">
            {announcement.deceasedName.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-ink/60 flex items-center gap-1 mb-1">
              <Calendar className="h-3 w-3" />
              {formatDate(announcement.publicationDate)}
            </p>
            <h3 className="font-semibold text-brand text-base mb-1 line-clamp-2">{announcement.title}</h3>
            <p className="text-sm text-ink/70 line-clamp-3">{announcement.description}</p>
          </div>
        </div>
        <div className="mt-4 pt-3 border-t border-sage/70 flex justify-end">
          <Link
            href={`/announcements/${announcement.id}`}
            className="inline-flex items-center gap-1 text-sm text-brand font-medium hover:gap-2 transition-all"
          >
            Read Announcement <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
