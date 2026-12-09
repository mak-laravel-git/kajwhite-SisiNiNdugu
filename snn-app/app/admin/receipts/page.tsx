"use client";

import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Table, TableRow, TableCell } from "@/components/ui/Table";
import { ButtonLink } from "@/components/ui/Button";
import { useStore } from "@/lib/store";
import { formatDate, formatCurrency } from "@/lib/utils";

const PAGE_SIZE = 12;

export default function AdminReceiptsPage() {
  const { data } = useStore();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [page, setPage] = useState(1);

  const receipts = useMemo(() => {
    return data.receipts
      .map((r) => ({ ...r, member: data.members.find((m) => m.id === r.memberId) }))
      .filter((r) => {
        if (type !== "all" && r.type !== type) return false;
        if (search && !r.receiptNumber.toLowerCase().includes(search.toLowerCase()) && !r.member?.fullName.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [data.receipts, data.members, search, type]);

  const totalPages = Math.ceil(receipts.length / PAGE_SIZE);
  const paged = receipts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <AdminPage title="Receipts" description={`${data.receipts.length} total receipts`}>
      <Card className="mb-6">
        <CardContent className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink/40" />
            <Input placeholder="Search by receipt # or member..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="pl-10" />
          </div>
          <Select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className="sm:w-48">
            <option value="all">All Types</option>
            <option value="joining_fee">Joining Fee</option>
            <option value="campaign_contribution">Campaign Contribution</option>
          </Select>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Table headers={["Receipt #", "Member", "Type", "Amount", "Date", ""]}>
            {paged.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-mono text-xs font-medium text-brand">{r.receiptNumber}</TableCell>
                <TableCell className="text-sm">{r.member?.fullName}</TableCell>
                <TableCell className="text-xs capitalize">{r.type.replace(/_/g, " ")}</TableCell>
                <TableCell>{formatCurrency(r.amount)}</TableCell>
                <TableCell className="text-xs text-ink/60">{formatDate(r.createdAt)}</TableCell>
                <TableCell><ButtonLink href={`/admin/receipts/${r.id}`} size="sm" variant="outline">View</ButtonLink></TableCell>
              </TableRow>
            ))}
          </Table>
          <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} totalItems={receipts.length} pageSize={PAGE_SIZE} />
        </CardContent>
      </Card>
    </AdminPage>
  );
}
