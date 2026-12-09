"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/Toast";
import { generateId } from "@/lib/utils";

export default function ComposeEmailPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { data, dispatch } = useStore();
  const toast = useToast();
  const [form, setForm] = useState({ recipientGroup: "all_members", subject: "", body: "" });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject || !form.body) {
      toast.error("Please complete subject and body");
      return;
    }
    const now = new Date().toISOString();
    const recipients = form.recipientGroup === "all_members"
      ? data.users.filter((u) => u.role === "member")
      : form.recipientGroup === "admins"
      ? data.users.filter((u) => u.role === "admin")
      : data.users.filter((u) => u.role === "member");
    recipients.forEach((r) => {
      dispatch({
        type: "ADD_EMAIL_LOG",
        log: {
          id: generateId("el"),
          to: r.email,
          recipientName: r.name,
          subject: form.subject,
          body: form.body,
          template: "custom",
          sentAt: now,
          status: "simulated_sent",
        },
      });
    });
    dispatch({
      type: "ADD_ADMIN_ACTIVITY",
      activity: { id: generateId("aa"), adminId: user!.id, adminName: user!.name, action: `Sent email to ${recipients.length} recipients`, target: form.subject, timestamp: now },
    });
    toast.success("Email sent (simulated)", `${recipients.length} recipients would receive this email.`);
    router.push("/admin/email-notifications/history");
  };

  return (
    <AdminPage title="Compose Email" breadcrumbs={[{ label: "Dashboard", href: "/admin/dashboard" }, { label: "Email", href: "/admin/email-notifications" }, { label: "Compose" }]}>
      <div className="max-w-2xl">
        <Card>
          <CardHeader><CardTitle>New Email</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Select label="Recipient Group" value={form.recipientGroup} onChange={(e) => setForm({ ...form, recipientGroup: e.target.value })}>
                <option value="all_members">All Members</option>
                <option value="eligible">Eligible Members</option>
                <option value="probationary">Probationary Members</option>
                <option value="admins">Administrators</option>
              </Select>
              <Input label="Subject" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
              <Textarea label="Message" required rows={8} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
              <div className="bg-sage/40 rounded-md p-3"><p className="text-xs text-ink/70">This is a simulated email. No actual email will be sent. The email will be logged in the email history.</p></div>
              <div className="flex justify-end gap-2 pt-4 border-t border-sage/70">
                <Button type="button" variant="outline" onClick={() => router.push("/admin/email-notifications")}>Cancel</Button>
                <Button type="submit" leftIcon={<Send className="h-4 w-4" />}>Send Email (Simulated)</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AdminPage>
  );
}
