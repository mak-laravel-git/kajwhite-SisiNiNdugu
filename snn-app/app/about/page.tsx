"use client";

import React from "react";
import Image from "next/image";
import { Heart, Eye, Scale, Users, ShieldCheck, HandHeart } from "lucide-react";
import { PublicLayout } from "@/components/public/PublicLayout";
import { Card, CardContent } from "@/components/ui/Card";

export default function AboutPage() {
  const values = [
    { icon: Heart, title: "Compassionate", desc: "We show up with empathy and care for our members and their families during their most difficult moments." },
    { icon: Scale, title: "Transparent & Accountable", desc: "We handle every contribution and distribution with full transparency and clear accountability." },
    { icon: Users, title: "Community-Driven", desc: "We are led by and serve the Tanzanian community, united by shared roots and shared purpose." },
    { icon: ShieldCheck, title: "Nonpolitical & Nonreligious", desc: "We welcome all members of the Tanzanian community regardless of political or religious affiliation." },
    { icon: HandHeart, title: "Family-Oriented", desc: "We treat every member as family — 'Sisi Ni Ndugu' means 'We are family.'" },
    { icon: Eye, title: "Trustworthy", desc: "We earn and protect the trust of our community through honesty and integrity." },
  ];

  return (
    <PublicLayout>
      <section className="bg-brand text-white py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <Image src="/logo.svg" alt="SNN logo" width={80} height={80} className="mx-auto mb-4" />
          <p className="text-sm font-semibold text-gold uppercase tracking-wider">About Us</p>
          <h1 className="mt-2 text-4xl md:text-5xl font-bold">Sisi Ni Ndugu</h1>
          <p className="mt-3 text-lg text-gold">"We are family"</p>
        </div>
      </section>

      <section className="py-16 md:py-20 bg-ivory">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <p className="text-lg text-ink/80 leading-relaxed">
            Sisi Ni Ndugu means "We are family." Founded in 2025, we are a Tanzanian bereavement support group serving Washington, DC, Maryland, and Virginia. We are nonpolitical and nonreligious, united by our Tanzanian roots and a commitment to showing up for one another in times of loss.
          </p>
          <p className="mt-4 text-lg text-ink/80 leading-relaxed">
            When an eligible member experiences a qualifying loss, our members contribute together, and the funds go directly to the next of kin.
          </p>
        </div>
      </section>

      <section className="py-16 bg-sage/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="border-l-4 border-l-gold">
              <CardContent>
                <p className="text-sm font-semibold text-gold-dark uppercase tracking-wider">Our Mission</p>
                <p className="mt-3 text-lg text-ink/80 leading-relaxed">
                  To ease the financial burden of bereavement by bringing our members together to provide dependable and equitable support to eligible families.
                </p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-gold">
              <CardContent>
                <p className="text-sm font-semibold text-gold-dark uppercase tracking-wider">Our Vision</p>
                <p className="mt-3 text-lg text-ink/80 leading-relaxed">
                  A connected Tanzanian community in the DMV where every member knows they can count on their community for support when they lose a loved one.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20 bg-ivory">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-sm font-semibold text-gold-dark uppercase tracking-wider">Our Values</p>
            <h2 className="mt-2 text-3xl md:text-4xl font-bold text-brand">What we stand for</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {values.map((v, i) => (
              <Card key={i}>
                <CardContent>
                  <div className="w-12 h-12 rounded-lg bg-brand/10 text-brand flex items-center justify-center mb-4">
                    <v.icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-semibold text-brand text-base mb-2">{v.title}</h3>
                  <p className="text-sm text-ink/70 leading-relaxed">{v.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20 bg-sage/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-sm font-semibold text-gold-dark uppercase tracking-wider">Our Founders</p>
            <h2 className="mt-2 text-3xl md:text-4xl font-bold text-brand">The people behind SNN</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
            <Card>
              <CardContent className="text-center">
                <div className="w-24 h-24 rounded-full bg-brand text-white flex items-center justify-center text-2xl font-bold mx-auto mb-4">KG</div>
                <h3 className="font-semibold text-brand text-lg">Khadija Gibson-White</h3>
                <p className="text-sm text-gold-dark">Co-Founder</p>
                <p className="mt-3 text-sm text-ink/60 italic">Biography pending. Official biography will be added once provided.</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="text-center">
                <div className="w-24 h-24 rounded-full bg-brand text-white flex items-center justify-center text-2xl font-bold mx-auto mb-4">ON</div>
                <h3 className="font-semibold text-brand text-lg">Omby Nyongole</h3>
                <p className="text-sm text-gold-dark">Co-Founder</p>
                <p className="mt-3 text-sm text-ink/60 italic">Biography and photograph pending. Official information will be added once provided.</p>
              </CardContent>
            </Card>
          </div>
          <p className="text-center text-xs text-ink/50 mt-6 max-w-2xl mx-auto">
            Founder biographies and photographs are pending official submission. Placeholder initials are shown until official assets are provided.
          </p>
        </div>
      </section>

      <section className="py-16 md:py-20 bg-ivory">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-sm font-semibold text-gold-dark uppercase tracking-wider">How We Support Families</p>
            <h2 className="mt-2 text-3xl md:text-4xl font-bold text-brand">Standing with our members</h2>
          </div>
          <div className="space-y-4">
            {[
              "When an eligible member experiences the loss of a covered family member, the SNN community is notified.",
              "Members contribute together via Zelle within the seven-day campaign window.",
              "Verified contributions are collected and tracked transparently.",
              "Funds are distributed to the verified next of kin of the bereaved family.",
              "A small administrative fee of $1 per verified contribution supports the operations of the organization.",
            ].map((step, i) => (
              <div key={i} className="flex items-start gap-4 bg-white rounded-lg border border-sage/70 p-5">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-brand text-white text-sm font-bold flex items-center justify-center">{i + 1}</div>
                <p className="text-sm text-ink/80 leading-relaxed pt-1">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
