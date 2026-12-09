"use client";

import React, { useState, useMemo } from "react";
import { Search } from "lucide-react";
import { MemberPage } from "@/components/member/MemberPage";
import { Card, CardContent } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/Badge";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { formatDate, formatCurrency, campaignStatusLabel, contributionStatusLabel } from "@/lib/utils";
import Link from "next/link";

const PAGE_SIZE = 8;

export default function MemberCampaignsPage() {
  const { user } = useAuth();
  const { data } = useStore();
  const member = user?.memberId ? data.members.find((m) => m.id === user.memberId) : null;
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const memberCampaigns = useMemo(() => {
    if (!member) return [];
    return data.campaigns
      .filter((c) => c.status !== "draft")
      .map((c) => {
        const contribution = data.contributions.find((ct) => ct.campaignId === c.id && ct.memberId === member.id);
        return { campaign: c, contribution };
      });
  }, [data.campaigns, data.contributions, member]);

  const filtered = useMemo(() => {
    return memberCampaigns.filter(({ campaign, contribution }) => {
      if (status === "outstanding" && !["unpaid", "overdue", "submitted_for_verification"].includes(contribution?.status ?? "")) return false;
      if (status === "paid" && contribution?.status !== "paid") return false;
      if (status === "active" && campaign.status !== "active") return false;
      if (status === "completed" && campaign.status !== "completed") return false;
      if (search && !campaign.title.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [memberCampaigns, search, status]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (!member) return null;

  return (
    <MemberPage title="Bereavement Campaigns" description="Campaigns you are required to contribute to">
      <Card className="mb-6">
        <CardContent className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink/40" />
            <Input placeholder="Search campaigns..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="pl-10" />
          </div>
          <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="sm:w-48">
            <option value="all">All Campaigns</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="outstanding">Outstanding</option>
            <option value="paid">Paid</option>
          </Select>
        </CardContent>
      </Card>

      {paged.length > 0 ? (
        <>
          <div className="grid sm:grid-cols-2 gap-4">
            {paged.map(({ campaign, contribution }) => (
              <Card key={campaign.id} className="hover:shadow-md transition-shadow">
                <CardContent>
                  <div className="flex items-center justify-between mb-2">
                    <StatusBadge status={campaign.status} labelMap={campaignStatusLabel} />
                    {contribution && <StatusBadge status={contribution.status} labelMap={contributionStatusLabel} />}
                  </div>
                  <Link href={`/member/campaigns/${campaign.id}`} className="block">
                    <h3 className="font-semibold text-brand text-sm mb-2 hover:underline">{campaign.title}</h3>
                  </Link>
                  <p className="text-xs text-ink/60 line-clamp-2 mb-3">{campaign.publicDescription}</p>
                  <div className="flex items-center justify-between text-xs text-ink/50 pt-3 border-t border-sage/70">
                    <span>Announced: {formatDate(campaign.announcementDate)}</span>
                    <span>Required: {formatCurrency(campaign.requiredAmount)}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} totalItems={filtered.length} pageSize={PAGE_SIZE} />
        </>
      ) : (
        <Card><EmptyState title="No campaigns found" description="Try adjusting your filters." /></Card>
      )}
    </MemberPage>
  );
}
