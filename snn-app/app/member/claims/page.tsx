"use client";

import React, { useMemo } from "react";
import { Plus, Gift } from "lucide-react";
import { MemberPage } from "@/components/member/MemberPage";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table, TableRow, TableCell } from "@/components/ui/Table";
import { StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { formatDate, claimStatusLabel } from "@/lib/utils";
import Link from "next/link";

export default function MemberClaimsPage() {
  const { user } = useAuth();
  const { data } = useStore();
  const member = user?.memberId ? data.members.find((m) => m.id === user.memberId) : null;

  const claims = useMemo(() => {
    if (!member) return [];
    return data.claims.filter((c) => c.memberId === member.id).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }, [data.claims, member]);

  if (!member) return null;

  return (
    <MemberPage
      title="Bereavement Claims"
      description="Your submitted bereavement claims"
      actions={<ButtonLink href="/member/claims/create" size="sm" leftIcon={<Plus className="h-4 w-4" />}>Submit a Claim</ButtonLink>}
    >
      {claims.length > 0 ? (
        <Table headers={["Reference", "Deceased", "Relationship", "Submitted", "Status", ""]}>
          {claims.map((c) => (
            <TableRow key={c.id}>
              <TableCell className="font-mono text-xs text-brand">{c.claimReference}</TableCell>
              <TableCell className="text-sm">{c.deceasedName}</TableCell>
              <TableCell className="text-xs text-ink/60 capitalize">{c.relationship}</TableCell>
              <TableCell className="text-xs text-ink/60">{formatDate(c.submittedAt)}</TableCell>
              <TableCell><StatusBadge status={c.status} labelMap={claimStatusLabel} /></TableCell>
              <TableCell><Link href={`/member/claims/${c.id}`} className="text-brand text-xs hover:underline">View</Link></TableCell>
            </TableRow>
          ))}
        </Table>
      ) : (
        <Card>
          <EmptyState
            icon={<Gift className="h-6 w-6" />}
            title="No claims submitted"
            description="Submit a bereavement claim when you experience a qualifying loss."
            action={<ButtonLink href="/member/claims/create" leftIcon={<Plus className="h-4 w-4" />}>Submit a Claim</ButtonLink>}
          />
        </Card>
      )}
    </MemberPage>
  );
}
