"use client";

import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { Table, TableRow, TableCell } from "@/components/ui/Table";
import { StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { useStore } from "@/lib/store";
import { formatDate, testimonialStatusLabel } from "@/lib/utils";

export default function AdminTestimonialsPage() {
  const { data } = useStore();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const items = useMemo(() => {
    return data.testimonials.filter((t) => {
      if (status !== "all" && t.status !== status) return false;
      if (search && !t.authorName.toLowerCase().includes(search.toLowerCase()) && !t.content.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    }).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }, [data.testimonials, search, status]);

  return (
    <AdminPage title="Testimonials" description="Moderate member testimonials">
      <Card className="mb-6">
        <CardContent className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink/40" />
            <Input placeholder="Search testimonials..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
          </div>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:w-48">
            <option value="all">All Statuses</option>
            {Object.entries(testimonialStatusLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </CardContent>
      </Card>
      <div className="space-y-3">
        {items.map((t) => (
          <Card key={t.id}>
            <CardContent>
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-sage flex items-center justify-center text-brand font-semibold text-sm">{t.authorName.charAt(0)}</div>
                  <div>
                    <p className="text-sm font-semibold text-brand">{t.authorName}</p>
                    <p className="text-xs text-ink/50">{formatDate(t.submittedAt)}</p>
                  </div>
                </div>
                <StatusBadge status={t.status} labelMap={testimonialStatusLabel} />
              </div>
              <p className="text-sm text-ink/80 italic mb-3">"{t.content}"</p>
              <div className="flex justify-end">
                <ButtonLink href={`/admin/testimonials/${t.id}`} size="sm" variant="outline">Review</ButtonLink>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </AdminPage>
  );
}
