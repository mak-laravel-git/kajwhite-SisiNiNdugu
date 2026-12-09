"use client";

import React from "react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { useStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { ShieldCheck, Info } from "lucide-react";

export default function AdminAccountsPage() {
  const { data } = useStore();
  const admins = data.users.filter((u) => u.role === "admin");

  return (
    <AdminPage title="Admin Accounts" breadcrumbs={[{ label: "Dashboard", href: "/admin/dashboard" }, { label: "Settings", href: "/admin/settings" }, { label: "Accounts" }]}>
      <div className="max-w-2xl space-y-4">
        <Card className="bg-sage/40">
          <CardContent>
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-gold flex-shrink-0 mt-0.5" />
              <p className="text-xs text-ink/70">SNN has two administrators with identical permissions but separate account identities. Administrative volunteer access is optional and not enabled in this prototype.</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Administrator Accounts</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {admins.map((a) => (
              <div key={a.id} className="flex items-center gap-3 p-3 border border-sage/70 rounded-md">
                <div className="w-10 h-10 rounded-full bg-brand text-white flex items-center justify-center font-semibold"><ShieldCheck className="h-5 w-5" /></div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-brand text-sm">{a.name}</p>
                  <p className="text-xs text-ink/60">{a.email}</p>
                </div>
                <StatusBadge status="approved" labelMap={{ approved: "Active" }} />
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Permissions</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-ink/70 mb-3">Both administrators have identical permissions:</p>
            <ul className="grid sm:grid-cols-2 gap-2 text-sm">
              {["Approve/reject applications", "Verify/reject payments", "Create/edit campaigns", "Manage members", "Record distributions", "Publish announcements", "Moderate testimonials", "View all reports", "Configure settings", "Import data", "Send emails (simulated)", "Edit website content"].map((p, i) => (
                <li key={i} className="flex items-center gap-2 text-xs"><ShieldCheck className="h-3.5 w-3.5 text-success" /> {p}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </AdminPage>
  );
}
