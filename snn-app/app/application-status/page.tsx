"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, FileSearch, Clock, CheckCircle2, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { StatusBadge } from "@/components/ui/Badge";
import { membershipStatusLabel, formatDate } from "@/lib/utils";

export default function ApplicationStatusPage() {
  const { user } = useAuth();
  const { data } = useStore();
  const member = user?.memberId ? data.members.find((m) => m.id === user.memberId) : null;

  return (
    <div className="min-h-screen bg-ivory">
      <header className="bg-white border-b border-sage/70">
        <div className="mx-auto max-w-3xl px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/logo.svg" alt="SNN" width={32} height={32} />
            <span className="font-bold text-brand">Sisi Ni Ndugu</span>
          </Link>
          <Link href="/login" className="inline-flex items-center gap-1 text-sm text-brand hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Sign in
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="text-center mb-8">
          <FileSearch className="h-12 w-12 text-gold mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-brand">Application Status</h1>
          <p className="mt-2 text-sm text-ink/60">Check the status of your membership application</p>
        </div>

        {!user || !member ? (
          <Card>
            <CardContent className="text-center py-10">
              <p className="text-sm text-ink/60">Sign in to view your application status.</p>
              <ButtonLink href="/login" className="mt-4">Sign In</ButtonLink>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm text-ink/60">Applicant</p>
                  <p className="font-semibold text-brand">{member.fullName}</p>
                </div>
                <StatusBadge status={member.status} labelMap={membershipStatusLabel} />
              </div>
              <dl className="grid sm:grid-cols-2 gap-3 text-sm pt-4 border-t border-sage/70">
                <div>
                  <dt className="text-ink/50 text-xs">Submitted</dt>
                  <dd className="text-ink">{formatDate(member.appliedAt)}</dd>
                </div>
                <div>
                  <dt className="text-ink/50 text-xs">Membership Number</dt>
                  <dd className="text-ink">{member.membershipNumber ?? "Not yet assigned"}</dd>
                </div>
              </dl>

              <div className="mt-6 space-y-3">
                <h3 className="text-sm font-semibold text-brand">Application Progress</h3>
                {[
                  { label: "Application Submitted", done: true, icon: CheckCircle2 },
                  { label: "Under Review", done: member.status !== "pending_approval", icon: Clock },
                  { label: "Decision Made", done: ["approved", "probationary", "eligible", "rejected", "removed"].includes(member.status), icon: member.status === "rejected" ? XCircle : CheckCircle2 },
                ].map((s, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <s.icon className={`h-5 w-5 ${s.done ? "text-success" : "text-ink/30"}`} />
                    <span className={`text-sm ${s.done ? "text-ink" : "text-ink/40"}`}>{s.label}</span>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-6 border-t border-sage/70">
                <ButtonLink href="/member/dashboard" className="w-full">View Dashboard</ButtonLink>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
