"use client";

import React, { useMemo } from "react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { Table, TableRow, TableCell } from "@/components/ui/Table";
import { StatCard } from "@/components/ui/StatCard";
import { ButtonLink } from "@/components/ui/Button";
import { useStore } from "@/lib/store";
import { membershipStatusLabel, formatDate, daysUntil } from "@/lib/utils";
import { BadgeCheck, Clock, AlertCircle } from "lucide-react";

export default function AdminEligibilityPage() {
  const { data } = useStore();
  const members = useMemo(() => data.members.filter((m) => ["probationary", "eligible", "overdue_contribution"].includes(m.status)), [data.members]);

  const eligible = members.filter((m) => m.status === "eligible").length;
  const probation = members.filter((m) => m.status === "probationary").length;
  const overdue = members.filter((m) => m.status === "overdue_contribution").length;

  return (
    <AdminPage title="Membership Eligibility" description="Track member eligibility status and progress">
      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard label="Eligible Members" value={eligible} icon={BadgeCheck} accent="success" />
        <StatCard label="On Probation" value={probation} icon={Clock} accent="info" />
        <StatCard label="Overdue" value={overdue} icon={AlertCircle} accent="error" />
      </div>
      <Card>
        <CardContent>
          <Table headers={["Member", "Status", "Membership #", "Probation End", "Days Left", ""]}>
            {members.map((m) => {
              const daysLeft = m.probationEndDate ? daysUntil(m.probationEndDate) : null;
              return (
                <TableRow key={m.id}>
                  <TableCell className="text-sm font-medium">{m.fullName}</TableCell>
                  <TableCell><StatusBadge status={m.status} labelMap={membershipStatusLabel} /></TableCell>
                  <TableCell className="text-xs font-mono">{m.membershipNumber ? `#${m.membershipNumber}` : "—"}</TableCell>
                  <TableCell className="text-xs text-ink/60">{formatDate(m.probationEndDate)}</TableCell>
                  <TableCell className="text-xs">{daysLeft !== null ? `${daysLeft} days` : "—"}</TableCell>
                  <TableCell><ButtonLink href={`/admin/members/${m.id}`} size="sm" variant="outline">View</ButtonLink></TableCell>
                </TableRow>
              );
            })}
          </Table>
        </CardContent>
      </Card>
    </AdminPage>
  );
}
