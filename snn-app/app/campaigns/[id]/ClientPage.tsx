"use client";

import React from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, Users, DollarSign, Clock, CheckCircle2 } from "lucide-react";
import { PublicLayout } from "@/components/public/PublicLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Progress } from "@/components/ui/Progress";
import { useStore } from "@/lib/store";
import { formatDate, formatCurrency, campaignStatusLabel } from "@/lib/utils";

export default function CampaignDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { data } = useStore();
  const campaign = data.campaigns.find((c) => c.id === params.id);

  if (!campaign) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-3xl px-4 py-20 text-center">
          <h1 className="text-2xl font-bold text-brand">Campaign not found</h1>
          <p className="mt-2 text-ink/60">The campaign you are looking for does not exist or has been removed.</p>
          <ButtonLink href="/campaigns" variant="outline" className="mt-6">Back to Campaigns</ButtonLink>
        </div>
      </PublicLayout>
    );
  }

  const contributions = data.contributions.filter((c) => c.campaignId === campaign.id);
  const paidCount = contributions.filter((c) => c.status === "paid").length;
  const collected = paidCount * campaign.requiredAmount;
  const expected = campaign.expectedContributors * campaign.requiredAmount;
  const pct = expected > 0 ? Math.round((collected / expected) * 100) : 0;
  const announcement = data.announcements.find((a) => a.id === campaign.relatedAnnouncementId);

  return (
    <PublicLayout>
      <section className="bg-brand text-white py-10">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Link href="/campaigns" className="inline-flex items-center gap-1 text-sm text-ivory/70 hover:text-white mb-3">
            <ArrowLeft className="h-4 w-4" /> Back to Campaigns
          </Link>
          <div className="flex items-center gap-3 mb-3">
            <StatusBadge status={campaign.status} labelMap={campaignStatusLabel} />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold">{campaign.title}</h1>
          <p className="mt-2 text-ivory/80">In memory of {campaign.deceasedName}</p>
        </div>
      </section>

      <section className="py-10 bg-ivory">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>About this campaign</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-ink/80 leading-relaxed">{campaign.publicDescription}</p>
                  {announcement && (
                    <div className="mt-4 pt-4 border-t border-sage/70">
                      <p className="text-xs text-ink/60 mb-1">Related announcement:</p>
                      <Link href={`/announcements/${announcement.id}`} className="text-sm text-brand font-medium hover:underline">
                        {announcement.title}
                      </Link>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Collection Summary</CardTitle>
                  <CardDescription>Public summary of contributions to this campaign</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-ink/60">Collected</p>
                      <p className="text-xl font-bold text-brand">{formatCurrency(collected)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-ink/60">Expected</p>
                      <p className="text-xl font-bold text-brand">{formatCurrency(expected)}</p>
                    </div>
                  </div>
                  <Progress value={pct} showLabel />
                  <div className="grid grid-cols-3 gap-4 pt-3 border-t border-sage/70">
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="h-4 w-4 text-brand" />
                      <span className="text-ink/70">{paidCount} / {campaign.expectedContributors} contributors</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <DollarSign className="h-4 w-4 text-brand" />
                      <span className="text-ink/70">{formatCurrency(campaign.requiredAmount)} per member</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-brand" />
                      <span className="text-ink/70">Deadline: {formatDate(campaign.deadline)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Campaign Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-ink/60">Announced</span>
                    <span className="font-medium text-ink">{formatDate(campaign.announcementDate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink/60">Deadline</span>
                    <span className="font-medium text-ink">{formatDate(campaign.deadline)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink/60">Status</span>
                    <StatusBadge status={campaign.status} labelMap={campaignStatusLabel} />
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink/60">Visibility</span>
                    <span className="font-medium text-ink capitalize">{campaign.visibility.replace("_", " ")}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-sage/40">
                <CardContent>
                  <p className="text-sm font-semibold text-brand mb-2">Are you a member?</p>
                  <p className="text-xs text-ink/70 mb-3">
                    Members can view their required contribution and submit payment through the member portal.
                  </p>
                  <ButtonLink href="/login" className="w-full" size="sm">Member Login</ButtonLink>
                </CardContent>
              </Card>

              {campaign.status === "completed" && (
                <Card className="border-l-4 border-l-success">
                  <CardContent>
                    <CheckCircle2 className="h-6 w-6 text-success mb-2" />
                    <p className="text-sm font-semibold text-brand">Campaign Completed</p>
                    <p className="text-xs text-ink/60 mt-1">
                      This campaign has concluded. Funds have been distributed to the verified next of kin.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
