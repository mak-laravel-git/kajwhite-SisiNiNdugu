"use client";

import React from "react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { Settings, Globe, Users, Megaphone, CreditCard, Mail, ShieldCheck, UserCog } from "lucide-react";

export default function AdminSettingsPage() {
  const sections = [
    { label: "General", desc: "Organization name, contact, timezone", href: "/admin/settings/general", icon: Globe },
    { label: "Membership", desc: "Joining fee, probation, reapplication", href: "/admin/settings/membership", icon: Users },
    { label: "Campaigns", desc: "Deadlines, contribution rules, fees", href: "/admin/settings/campaigns", icon: Megaphone },
    { label: "Payment", desc: "Zelle details, verification settings", href: "/admin/settings/payment", icon: CreditCard },
    { label: "Email", desc: "Simulated SMTP configuration", href: "/admin/settings/email", icon: Mail },
    { label: "Privacy", desc: "Data visibility and retention", href: "/admin/settings/privacy", icon: ShieldCheck },
    { label: "Admin Accounts", desc: "Manage administrator accounts", href: "/admin/settings/accounts", icon: UserCog },
  ];
  return (
    <AdminPage title="Settings" description="Configure SNN prototype settings">
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sections.map((s) => (
          <ButtonLink key={s.href} href={s.href}>
            <Card className="hover:shadow-md transition-shadow h-full"><CardContent>
              <div className="w-10 h-10 rounded-lg bg-brand/10 text-brand flex items-center justify-center mb-3"><s.icon className="h-5 w-5" /></div>
              <h3 className="font-semibold text-brand text-sm mb-1">{s.label}</h3>
              <p className="text-xs text-ink/60">{s.desc}</p>
            </CardContent></Card>
          </ButtonLink>
        ))}
      </div>
    </AdminPage>
  );
}
