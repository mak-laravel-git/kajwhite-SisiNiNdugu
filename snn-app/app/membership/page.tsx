"use client";

import React from "react";
import { CheckCircle2, DollarSign, CalendarClock, Users, AlertTriangle, RotateCcw, HeartHandshake } from "lucide-react";
import { PublicLayout } from "@/components/public/PublicLayout";
import { Card, CardContent } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";

export default function MembershipPage() {
  const benefits = [
    "Financial support from the community during a qualifying bereavement",
    "Connection to a compassionate, trusted Tanzanian community in DMV",
    "Transparent contribution tracking and receipt system",
    "Member portal with campaign updates and announcement notifications",
    "Eligibility to receive funds after completing the 90-day probationary period",
    "Voting participation in community decisions (proposed)",
  ];

  const eligibility = [
    "Member of the Tanzanian community",
    "Resident of Washington DC, Maryland, or Virginia (specific geographic restrictions being finalized)",
    "Willingness to complete a 90-day probationary period",
    "Commitment to making all required campaign contributions",
    "Payment of the one-time $20 joining fee",
  ];

  const covered = [
    "Eligible registered member",
    "Member's spouse",
    "Member's child",
    "Member's brother",
    "Member's sister",
    "Member's mother",
    "Member's father",
  ];

  return (
    <PublicLayout>
      <section className="bg-brand text-white py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-sm font-semibold text-gold uppercase tracking-wider">Membership</p>
          <h1 className="mt-2 text-4xl md:text-5xl font-bold">Join the SNN family</h1>
          <p className="mt-3 text-lg text-ivory/80 max-w-2xl mx-auto">
            Become part of a community that shows up for one another during life's most difficult moments.
          </p>
        </div>
      </section>

      {/* Overview */}
      <section className="py-16 md:py-20 bg-ivory">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <p className="text-lg text-ink/80 leading-relaxed">
            Sisi Ni Ndugu is a community-driven bereavement support group. Members pay a one-time $20 joining fee and commit to contributing to bereavement campaigns when a fellow member experiences a qualifying loss. After a 90-day probationary period and meeting all contribution requirements, members become eligible to receive support.
          </p>
          <div className="mt-8 grid sm:grid-cols-3 gap-4">
            <Card>
              <CardContent className="text-center">
                <DollarSign className="h-8 w-8 text-gold mx-auto mb-2" />
                <p className="text-2xl font-bold text-brand">$20</p>
                <p className="text-xs text-ink/60 mt-1">One-time joining fee</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="text-center">
                <CalendarClock className="h-8 w-8 text-gold mx-auto mb-2" />
                <p className="text-2xl font-bold text-brand">90 Days</p>
                <p className="text-xs text-ink/60 mt-1">Probationary period</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="text-center">
                <CalendarClock className="h-8 w-8 text-gold mx-auto mb-2" />
                <p className="text-2xl font-bold text-brand">7 Days</p>
                <p className="text-xs text-ink/60 mt-1">Contribution deadline</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Eligibility */}
      <section className="py-16 bg-sage/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-8">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-brand mb-4">Eligibility Requirements</h2>
              <ul className="space-y-3">
                {eligibility.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-ink">
                    <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-brand mb-4">Membership Benefits</h2>
              <ul className="space-y-3">
                {benefits.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-ink">
                    <HeartHandshake className="h-5 w-5 text-gold flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Registration process */}
      <section className="py-16 md:py-20 bg-ivory">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-brand">Registration Process</h2>
            <p className="mt-2 text-ink/70">Five simple steps to become a member</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { title: "Personal Info", desc: "Provide your name, contact, and address" },
              { title: "Next of Kin", desc: "Designate a next of kin for fund distribution" },
              { title: "Family Info", desc: "List covered family members" },
              { title: "Review Policies", desc: "Acknowledge membership terms and policies" },
              { title: "Submit & Pay", desc: "Submit application and pay $20 joining fee" },
            ].map((step, i) => (
              <Card key={i}>
                <CardContent>
                  <div className="w-8 h-8 rounded-full bg-brand text-white text-sm font-bold flex items-center justify-center mb-3">
                    {i + 1}
                  </div>
                  <h3 className="font-semibold text-brand text-sm mb-1">{step.title}</h3>
                  <p className="text-xs text-ink/60 leading-relaxed">{step.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Covered family relationships */}
      <section className="py-16 bg-sage/30">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Users className="h-10 w-10 text-gold mx-auto mb-3" />
            <h2 className="text-3xl md:text-4xl font-bold text-brand">Covered Family Relationships</h2>
            <p className="mt-2 text-ink/70">SNN provides bereavement support for the loss of:</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 max-w-3xl mx-auto">
            {covered.map((rel, i) => (
              <div key={i} className="bg-white rounded-lg border border-sage/70 p-4 flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0" />
                <span className="text-sm font-medium text-ink">{rel}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Removal & reapplication */}
      <section className="py-16 md:py-20 bg-ivory">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="border-l-4 border-l-warning">
              <CardContent>
                <AlertTriangle className="h-8 w-8 text-warning mb-3" />
                <h3 className="font-semibold text-brand text-lg mb-2">Membership Removal</h3>
                <p className="text-sm text-ink/70 leading-relaxed">
                  Missing a required contribution may result in membership removal. Removal is an administrative decision — not automatic. Administrators review each case individually before any action is taken.
                </p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-info">
              <CardContent>
                <RotateCcw className="h-8 w-8 text-info mb-3" />
                <h3 className="font-semibold text-brand text-lg mb-2">Reapplication</h3>
                <p className="text-sm text-ink/70 leading-relaxed">
                  Members removed for missed contributions must wait 90 days before reapplying. After the waiting period, a new application may be submitted and will be reviewed by administrators.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-brand text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold">Ready to join?</h2>
          <p className="mt-3 text-ivory/80 max-w-xl mx-auto">
            Become a member of Sisi Ni Ndugu and stand with our community.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 justify-center">
            <ButtonLink href="/register" size="lg" variant="gold">Become a Member</ButtonLink>
            <ButtonLink href="/login" size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">Member Login</ButtonLink>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
