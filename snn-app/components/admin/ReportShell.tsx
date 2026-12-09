"use client";

import React from "react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Table, TableRow, TableCell } from "@/components/ui/Table";
import { Button } from "@/components/ui/Button";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/Toast";
import { Download, Printer } from "lucide-react";

export function ReportShell({ title, description, stats, tableHeaders, tableRows, children }: {
  title: string;
  description: string;
  stats: { label: string; value: string | number; icon: any; accent?: any }[];
  tableHeaders: string[];
  tableRows: React.ReactNode[][];
  children?: React.ReactNode;
}) {
  const { data } = useStore();
  const toast = useToast();

  const exportCsv = () => {
    const headers = tableHeaders;
    const rows = tableRows.map((r) => r.map((cell) => {
      if (cell === null || cell === undefined || typeof cell === "object") return "";
      return String(cell);
    }));
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `snn-${title.toLowerCase().replace(/\s+/g, "-")}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success("Export complete", "CSV file downloaded.");
  };

  return (
    <AdminPage
      title={title}
      description={description}
      breadcrumbs={[{ label: "Dashboard", href: "/admin/dashboard" }, { label: "Reports", href: "/admin/reports" }, { label: title }]}
      actions={<>
        <Button variant="outline" size="sm" onClick={() => window.print()} leftIcon={<Printer className="h-4 w-4" />}>Print</Button>
        <Button size="sm" onClick={exportCsv} leftIcon={<Download className="h-4 w-4" />}>Export CSV</Button>
      </>}
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((s, i) => <StatCard key={i} label={s.label} value={s.value} icon={s.icon} accent={s.accent ?? "brand"} />)}
      </div>
      {children}
      <Card>
        <CardHeader><CardTitle>Detailed Records</CardTitle></CardHeader>
        <CardContent>
          <Table headers={tableHeaders}>
            {tableRows.map((row, i) => (
              <TableRow key={i}>
                {row.map((cell, j) => <TableCell key={j}>{cell}</TableCell>)}
              </TableRow>
            ))}
          </Table>
        </CardContent>
      </Card>
    </AdminPage>
  );
}
