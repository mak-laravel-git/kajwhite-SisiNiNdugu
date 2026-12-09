"use client";

import React, { useState } from "react";
import { Save, ShieldCheck } from "lucide-react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/Toast";

export default function AdminProfilePage() {
  const { user } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");

  const handleSave = () => toast.success("Profile updated (simulated)");

  return (
    <AdminPage title="My Profile" description="Your administrator account">
      <div className="max-w-2xl space-y-4">
        <Card>
          <CardContent className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-brand text-white flex items-center justify-center text-2xl font-bold">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <div>
              <p className="font-semibold text-brand text-lg">{user?.name}</p>
              <p className="text-sm text-ink/60">{user?.email}</p>
              <p className="text-xs text-gold-dark mt-1">Administrator</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Account Information</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <div className="flex justify-end pt-4 border-t border-sage/70">
              <Button onClick={handleSave} leftIcon={<Save className="h-4 w-4" />}>Save Changes</Button>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-sage/40">
          <CardContent>
            <p className="text-xs text-ink/70">As an administrator, you have full access to all SNN management features. Both administrators have identical permissions.</p>
          </CardContent>
        </Card>
      </div>
    </AdminPage>
  );
}
