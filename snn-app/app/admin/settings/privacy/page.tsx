"use client";

import React, { useState } from "react";
import { Save } from "lucide-react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

export default function PrivacySettingsPage() {
  const toast = useToast();
  const [prefs, setPrefs] = useState({
    publicCampaignInfo: true,
    claimVisibility: false,
    fundDistributionVisibility: false,
    memberDataAccess: false,
    dataRetentionDays: 365,
  });

  const handleSave = () => toast.success("Privacy settings saved");

  return (
    <AdminPage title="Privacy Settings" breadcrumbs={[{ label: "Dashboard", href: "/admin/dashboard" }, { label: "Settings", href: "/admin/settings" }, { label: "Privacy" }]}>
      <div className="max-w-2xl">
        <Card>
          <CardHeader><CardTitle>Data Visibility & Privacy</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {[
              { key: "publicCampaignInfo", label: "Show campaign info publicly", desc: "Active/completed campaigns visible on public website" },
              { key: "claimVisibility", label: "Show claim details to members", desc: "Allow members to see claim information" },
              { key: "fundDistributionVisibility", label: "Show fund distribution publicly", desc: "Display distribution amounts on public pages" },
              { key: "memberDataAccess", label: "Allow members to see other member names", desc: "Member directory visibility" },
            ].map((p) => (
              <label key={p.key} className="flex items-start justify-between gap-3 p-3 rounded-md border border-sage/70 cursor-pointer hover:bg-ivory/50">
                <div><p className="text-sm font-medium text-ink">{p.label}</p><p className="text-xs text-ink/60">{p.desc}</p></div>
                <input type="checkbox" checked={(prefs as any)[p.key]} onChange={(e) => setPrefs({ ...prefs, [p.key]: e.target.checked })} className="mt-1 rounded border-sage" />
              </label>
            ))}
            <div className="pt-3 border-t border-sage/70">
              <p className="text-sm font-medium text-ink mb-2">Data Retention (days)</p>
              <input type="number" value={prefs.dataRetentionDays} onChange={(e) => setPrefs({ ...prefs, dataRetentionDays: Number(e.target.value) })} className="block w-full sm:w-48 rounded-md border border-sage bg-white px-3.5 py-2.5 text-sm" />
              <p className="text-xs text-ink/50 mt-1">Number of days to retain member data after membership ends</p>
            </div>
            <div className="flex justify-end pt-3 border-t border-sage/70">
              <Button onClick={handleSave} leftIcon={<Save className="h-4 w-4" />}>Save Settings</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminPage>
  );
}
