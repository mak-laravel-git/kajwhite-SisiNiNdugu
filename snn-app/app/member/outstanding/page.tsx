"use client";

import React, { useMemo } from "react";
import { AlertCircle, ArrowRight } from "lucide-react";
import { MemberPage } from "@/components/member/MemberPage";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { formatDate, formatCurrency, contributionStatusLabel, daysUntil } from "@/lib/utils";
import Link from "next/link";

export default function OutstandingPage() {
  const { user } = useAuth();
  const { data } = useStore();
  const member = user?.memberId ? data.members.find((m) => m.id === user.memberId) : null;

  const outstanding = useMemo(() => {
    if (!member) return [];
    return data.contributions
      .filter((c) => c.memberId === member.id && ["unpaid", "overdue", "submitted_for_verification", "rejected"].includes(c.status))
      .map((c) => ({ ...c, campaign: data.campaigns.find((cp) => cp.id === c.campaignId) }))
      .sort((a, b) => (a.campaign?.deadline ?? "").localeCompare(b.campaign?.deadline ?? ""));
  }, [data.contributions, data.campaigns, member]);

  if (!member) return null;

  return (
    <MemberPage title="Outstanding Contributions" description="Contributions requiring your attention">
      {outstanding.length > 0 ? (
        <div className="space-y-3">
          {outstanding.map((c) => {
            const daysLeft = c.campaign ? daysUntil(c.campaign.deadline) : 0;
            return (
              <Card key={c.id} className={c.status === "overdue" ? "border-l-4 border-l-error" : "border-l-4 border-l-warning"}>
                <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <StatusBadge status={c.status} labelMap={contributionStatusLabel} />
                      {c.campaign && (
                        <Link href={`/member/campaigns/${c.campaignId}`} className="font-semibold text-brand text-sm hover:underline truncate">
                          {c.campaign.title}
                        </Link>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-ink/60">
                      <span>Required: <strong className="text-ink">{formatCurrency(c.requiredAmount)}</strong></span>
                      {c.campaign && <span>Deadline: <strong className="text-ink">{formatDate(c.campaign.deadline)}</strong></span>}
                      <span className={daysLeft < 0 ? "text-error font-medium" : daysLeft < 3 ? "text-warning font-medium" : ""}>
                        {daysLeft > 0 ? `${daysLeft} days remaining` : "OVERDUE"}
                      </span>
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    {c.status === "submitted_for_verification" ? (
                      <span className="text-xs text-info px-3 py-2">Pending verification</span>
                    ) : (
                      <ButtonLink href={`/member/campaigns/${c.campaignId}`} size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                        Submit Payment
                      </ButtonLink>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<AlertCircle className="h-6 w-6" />}
            title="No outstanding contributions"
            description="You are all caught up. There are no contributions requiring your attention at this time."
          />
        </Card>
      )}
    </MemberPage>
  );
}
