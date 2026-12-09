"use client";

import React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, Clock, FileText } from "lucide-react";
import { PublicLayout } from "@/components/public/PublicLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { useStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";

export default function AnnouncementDetailPage() {
  const params = useParams();
  const { data } = useStore();
  const announcement = data.announcements.find((a) => a.id === params.id);

  if (!announcement) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-3xl px-4 py-20 text-center">
          <h1 className="text-2xl font-bold text-brand">Announcement not found</h1>
          <ButtonLink href="/announcements" variant="outline" className="mt-6">Back to Announcements</ButtonLink>
        </div>
      </PublicLayout>
    );
  }

  const campaign = announcement.relatedCampaignId
    ? data.campaigns.find((c) => c.id === announcement.relatedCampaignId)
    : null;

  return (
    <PublicLayout>
      <section className="bg-brand text-white py-10">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Link href="/announcements" className="inline-flex items-center gap-1 text-sm text-ivory/70 hover:text-white mb-3">
            <ArrowLeft className="h-4 w-4" /> All Announcements
          </Link>
          <p className="text-xs text-gold uppercase tracking-wider mb-2">In Loving Memory</p>
          <h1 className="text-3xl md:text-4xl font-bold">{announcement.title}</h1>
        </div>
      </section>

      <section className="py-10 bg-ivory">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Card>
            <CardContent>
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 mb-6">
                <div className="w-24 h-24 rounded-full bg-sage flex items-center justify-center text-brand font-bold text-3xl flex-shrink-0">
                  {announcement.deceasedName.charAt(0)}
                </div>
                <div className="text-center sm:text-left">
                  <h2 className="text-xl font-semibold text-brand">{announcement.deceasedName}</h2>
                  <div className="mt-2 space-y-1 text-sm text-ink/60">
                    {announcement.dateOfDeath && (
                      <p className="flex items-center gap-1.5 justify-center sm:justify-start">
                        <Clock className="h-3.5 w-3.5" /> Date of death: {formatDate(announcement.dateOfDeath)}
                      </p>
                    )}
                    <p className="flex items-center gap-1.5 justify-center sm:justify-start">
                      <Calendar className="h-3.5 w-3.5" /> Published: {formatDate(announcement.publicationDate)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="prose prose-sm max-w-none">
                <p className="text-sm text-ink/80 leading-relaxed whitespace-pre-line">{announcement.description}</p>
              </div>

              {campaign && (
                <div className="mt-6 pt-6 border-t border-sage/70">
                  <p className="text-xs text-ink/60 mb-2 flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5" /> Related campaign
                  </p>
                  <Link
                    href={`/campaigns/${campaign.id}`}
                    className="text-sm font-medium text-brand hover:underline"
                  >
                    {campaign.title}
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="mt-6 text-center">
            <p className="text-sm text-ink/60 mb-3">Members can contribute to the related campaign through the member portal.</p>
            <ButtonLink href="/login" variant="outline">Member Login</ButtonLink>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
