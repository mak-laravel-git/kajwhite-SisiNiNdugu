"use client";

import React from "react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

export default function CreateMemberPage() {
  const toast = useToast();
  return (
    <AdminPage title="Add Member" description="Manually create a new member record">
      <div className="max-w-2xl">
        <Card>
          <CardHeader><CardTitle>Member Information</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={(e) => { e.preventDefault(); toast.success("Member created (simulated)", "Member would be added to the directory."); }} className="space-y-4">
              <Input label="Full Name" required />
              <div className="grid sm:grid-cols-2 gap-4">
                <Input label="Email" type="email" required />
                <Input label="Phone" required />
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <Select label="Country"><option>USA</option></Select>
                <Input label="State" required />
                <Input label="City" required />
              </div>
              <Input label="Next of Kin Name" required />
              <div className="grid sm:grid-cols-2 gap-4">
                <Select label="Next of Kin Relationship"><option>Spouse</option><option>Child</option><option>Brother</option><option>Sister</option><option>Mother</option><option>Father</option></Select>
                <Input label="Next of Kin Contact" required />
              </div>
              <div className="bg-sage/40 rounded-md p-3">
                <p className="text-xs text-ink/70">Membership number will be assigned automatically upon approval. The new member will start with pending status and can be approved from the Applications page.</p>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-sage/70">
                <Button type="button" variant="outline" onClick={() => window.history.back()}>Cancel</Button>
                <Button type="submit">Create Member</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AdminPage>
  );
}
