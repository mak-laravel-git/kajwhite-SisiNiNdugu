"use client";

import React, { useState } from "react";
import { User, Save, X, Camera } from "lucide-react";
import { MemberPage } from "@/components/member/MemberPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/Toast";
import type { Member } from "@/lib/types";

export default function ProfilePage() {
  const { user } = useAuth();
  const { data, dispatch } = useStore();
  const toast = useToast();
  const member = user?.memberId ? data.members.find((m) => m.id === user.memberId) : null;
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Member | null>(member ?? null);

  if (!member || !form) return null;

  const handleSave = () => {
    dispatch({ type: "UPDATE_MEMBER", member: form });
    toast.success("Profile updated", "Your personal information has been saved.");
    setEditing(false);
  };

  const handleCancel = () => {
    setForm(member);
    setEditing(false);
  };

  return (
    <MemberPage
      title="My Profile"
      description="View and update your personal information"
      actions={editing ? (
        <>
          <Button variant="outline" size="sm" onClick={handleCancel} leftIcon={<X className="h-4 w-4" />}>Cancel</Button>
          <Button size="sm" onClick={handleSave} leftIcon={<Save className="h-4 w-4" />}>Save Changes</Button>
        </>
      ) : (
        <Button size="sm" variant="outline" onClick={() => setEditing(true)}>Edit Profile</Button>
      )}
    >
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Photo + summary */}
        <Card>
          <CardContent className="text-center">
            <div className="relative w-24 h-24 mx-auto mb-3">
              <div className="w-24 h-24 rounded-full bg-brand text-white flex items-center justify-center text-3xl font-bold">
                {member.fullName.charAt(0)}
              </div>
              {editing && (
                <button className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-gold text-white flex items-center justify-center shadow-md" title="Upload photo (simulated)">
                  <Camera className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <p className="font-semibold text-brand">{member.fullName}</p>
            <p className="text-xs text-ink/50">{member.email}</p>
            {editing && <p className="text-[10px] text-ink/40 mt-2">Photo upload is simulated in this prototype.</p>}
          </CardContent>
        </Card>

        {/* Form */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input label="Full Name" value={form.fullName} disabled={!editing} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Email" type="email" value={form.email} disabled={!editing} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <Input label="Phone" value={form.phone} disabled={!editing} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <Select label="Country" value={form.country} disabled={!editing} onChange={(e) => setForm({ ...form, country: e.target.value })}>
                <option value="USA">USA</option>
              </Select>
              <Input label="State" value={form.state} disabled={!editing} onChange={(e) => setForm({ ...form, state: e.target.value })} />
              <Input label="City" value={form.city} disabled={!editing} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
          </CardContent>
        </Card>
      </div>
    </MemberPage>
  );
}
