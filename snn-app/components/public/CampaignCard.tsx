"use client";

import React from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { Progress } from "@/components/ui/Progress";
import { Calendar, Users, DollarSign, ArrowRight } from "lucide-react";
import { formatDate, formatCurrency, campaignStatusLabel } from "@/lib/utils";
import type { Campaign } from "@/lib/types";
import { useStore } from "@/lib/store";

interface CampaignCardProps {
  campaign: Campaign;
  href?: string;
}

export function CampaignCard({ campaign, href }: CampaignCardProps) {
  const { data } = useStore();
  const contributions = data.contributions.filter((c) => c.campaignId === campaign.id);
  const paidCount = contributions.filter((c) => c.status === "paid").length;
  const collected = paidCount * campaign.requiredAmount;
  const expected = campaign.expectedContributors * campaign.requiredAmount;
  const pct = expected > 0 ? Math.round((collected / expected) * 100) : 0;
  const targetHref = href ?? `/campaigns/${campaign.id}`;

  return (
    <Card className="flex flex-col h-full hover:shadow-md transition-shadow">
      <CardContent className="flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-3">
          <StatusBadge status={campaign.status} labelMap={campaignStatusLabel} />
          <span className="text-xs text-ink/50 flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {formatDate(campaign.announcementDate)}
          </span>
        </div>
        <h3 className="font-semibold text-brand text-base mb-2 line-clamp-2">{campaign.title}</h3>
        <p className="text-sm text-ink/70 line-clamp-3 mb-4 flex-1">{campaign.publicDescription}</p>

        <div className="space-y-3 mt-auto">
          <div className="flex items-center justify-between text-xs text-ink/60">
            <span className="flex items-center gap-1">
              <DollarSign className="h-3.5 w-3.5" />
              {formatCurrency(collected)} raised
            </span>
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {paidCount} / {campaign.expectedContributors}
            </span>
          </div>
          <Progress value={pct} />
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink/60">
              Deadline: <span className="text-ink font-medium">{formatDate(campaign.deadline)}</span>
            </span>
            <Link
              href={targetHref}
              className="inline-flex items-center gap-1 text-brand font-medium hover:gap-2 transition-all"
            >
              View Campaign <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
