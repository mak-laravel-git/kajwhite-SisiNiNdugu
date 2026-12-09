"use client";

import React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, Clock, FileText } from "lucide-react";
import { MemberPage } from "@/components/member/MemberPage";
import { Card, CardContent } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { useStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";

export default function MemberAnnouncementDetailPage() {
  const params = useParams();
  const { data } = useStore();
  const announcement = data.announcements.find((a) => a.id === params.id);

  if (!announcement) {
    return (
      <MemberPage title="Announcement not found">
        <Card><CardContent className="text-center py-10">
          <ButtonLink href="/member/announcements" variant="outline">Back to Announcements</ButtonLink>
        </CardContent></Card>
      </MemberPage>
    );
  }

  const campaign = announcement.relatedCampaignId ? data.campaigns.find((c) => c.id === announcement.relatedCampaignId) : null;

  return (
    <MemberPage
      title={announcement.title}
      description={`In memory of ${announcement.deceasedName}`}
      breadcrumbs={[{ label: "Dashboard", href: "/member/dashboard" }, { label: "Announcements", href: "/member/announcements" }, { label: "Details" }]}
    >
      <div className="max-w-3xl">
        <Card>
          <CardContent>
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 mb-6">
              <div className="w-24 h-24 rounded-full bg-sage flex items-center justify-center text-brand font-bold text-3xl flex-shrink-0">
                {announcement.deceasedName.charAt(0)}
              </div>
              <div className="text-center sm:text-left">
                <h2 className="text-xl font-semibold text-brand">{announcement.deceasedName}</h2>
                <div className="mt-2 space-y-1 text-sm text-ink/60">
                  {announcement.dateOfDeath && <p className="flex items-center gap-1.5 justify-center sm:justify-start"><Clock className="h-3.5 w-3.5" /> Date of death: {formatDate(announcement.dateOfDeath)}</p>}
                  <p className="flex items-center gap-1.5 justify-center sm:justify-start"><Calendar className="h-3.5 w-3.5" /> Published: {formatDate(announcement.publicationDate)}</p>
                </div>
              </div>
            </div>
            <p className="text-sm text-ink/80 leading-relaxed whitespace-pre-line">{announcement.description}</p>
            {campaign && (
              <div className="mt-6 pt-6 border-t border-sage/70">
                <p className="text-xs text-ink/60 mb-2 flex items-center gap-1.5"><FileText className="h-3.5 w-3.5" /> Related campaign</p>
                <Link href={`/member/campaigns/${campaign.id}`} className="text-sm font-medium text-brand hover:underline">{campaign.title}</Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MemberPage>
  );
}
