"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  HeartHandshake,
  Users,
  CalendarClock,
  Gift,
  ArrowRight,
  CheckCircle2,
  Phone,
  Mail,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { PublicLayout } from "@/components/public/PublicLayout";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { CampaignCard } from "@/components/public/CampaignCard";
import { AnnouncementCard } from "@/components/public/AnnouncementCard";
import { useStore } from "@/lib/store";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function HomePage() {
  const { data } = useStore();
  const activeCampaigns = data.campaigns.filter((c) => c.status === "active").slice(0, 3);
  const publishedAnnouncements = data.announcements
    .filter((a) => a.status === "published")
    .slice(0, 3);
  const approvedTestimonials = data.testimonials.filter((t) => t.status === "approved").slice(0, 3);

  const totalMembers = data.members.filter((m) =>
    ["approved", "probationary", "eligible"].includes(m.status)
  ).length;
  const eligibleMembers = data.members.filter((m) => m.status === "eligible").length;
  const totalCampaigns = data.campaigns.length;
  const totalContributions = data.contributions
    .filter((c) => c.status === "paid")
    .reduce((sum, c) => sum + c.requiredAmount, 0);
  const familiesSupported = data.campaigns.filter((c) => c.status === "completed").length;

  const howItWorks = [
    { icon: Users, title: "Become a Member", desc: "Complete the simple registration and pay a one-time $20 joining fee." },
    { icon: ShieldCheck, title: "Complete Requirements", desc: "Finish your 90-day probationary period and meet all contribution requirements." },
    { icon: Gift, title: "Contribute to Campaigns", desc: "When a fellow member experiences a loss, contribute via Zelle within 7 days." },
    { icon: HeartHandshake, title: "Receive Support", desc: "When eligible, the community stands with you and your family in difficult times." },
  ];

  return (
    <PublicLayout>
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-brand via-brand-700 to-brand-800 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10" aria-hidden="true">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-gold blur-3xl" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-gold blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="grid lg:grid-cols-2 gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/15 rounded-full px-4 py-1.5 text-sm font-medium sm:px-5 sm:py-2 sm:text-base mb-5">
                <span className="h-2.5 w-2.5 rounded-full bg-gold animate-pulse" />
                Serving the Tanzanian community in DMV
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight tracking-tight">
                Together, <span className="text-gold">We Are Family.</span>
              </h1>
              <p className="mt-5 text-lg text-ivory/80 max-w-xl leading-relaxed">
                Standing together to support our Tanzanian community through life's most difficult moments.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href="/register" size="lg" variant="gold">
                  Become a Member
                </ButtonLink>
                <ButtonLink
                  href="/login"
                  size="lg"
                  variant="outline"
                  className="border-white/30 text-white hover:bg-white/10"
                >
                  Member Login
                </ButtonLink>
              </div>
              <p className="mt-4 text-xs text-ivory/60">
                One-time $20 joining fee · No subscriptions · 90-day probation
              </p>
            </div>
            <div className="hidden lg:flex justify-center">
              <div className="relative">
                <div className="w-72 h-72 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center">
                  <Image src="/logo.svg" alt="SNN emblem" width={200} height={200} />
                </div>
                <div className="absolute -bottom-4 -right-4 bg-white text-brand rounded-lg shadow-xl p-4 max-w-[200px]">
                  <p className="text-xs font-semibold">Umoja Wetu ndio Udugu Wetu</p>
                  <p className="text-[10px] text-ink/60 mt-1">Our unity is our brotherhood</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 md:py-20 bg-ivory">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-sm font-semibold text-gold-dark uppercase tracking-wider">How It Works</p>
            <h2 className="mt-2 text-3xl md:text-4xl font-bold text-brand">Standing together, step by step</h2>
            <p className="mt-3 text-ink/70">
              Sisi Ni Ndugu brings our community together to provide dependable support when families need it most.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {howItWorks.map((step, i) => (
              <Card key={i} className="relative">
                <CardContent>
                  <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-gold text-white text-sm font-bold flex items-center justify-center">
                    {i + 1}
                  </div>
                  <div className="w-12 h-12 rounded-lg bg-brand/10 text-brand flex items-center justify-center mb-4">
                    <step.icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-semibold text-brand text-base mb-2">{step.title}</h3>
                  <p className="text-sm text-ink/70 leading-relaxed">{step.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Active Campaigns */}
      <section className="py-16 md:py-20 bg-sage/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-10">
            <div>
              <p className="text-sm font-semibold text-gold-dark uppercase tracking-wider">Bereavement Campaigns</p>
              <h2 className="mt-2 text-3xl md:text-4xl font-bold text-brand">Active community support</h2>
              <p className="mt-2 text-ink/70 max-w-2xl">
                When a member experiences a qualifying loss, the community comes together. View active campaigns and contribute.
              </p>
            </div>
            <ButtonLink href="/campaigns" variant="outline" rightIcon={<ArrowRight className="h-4 w-4" />}>
              All Campaigns
            </ButtonLink>
          </div>
          {activeCampaigns.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeCampaigns.map((c) => (
                <CampaignCard key={c.id} campaign={c} />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12 text-ink/60">
                No active campaigns at this time. Please check back later.
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      {/* Membership Section */}
      <section className="py-16 md:py-20 bg-ivory">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-sm font-semibold text-gold-dark uppercase tracking-wider">Membership</p>
              <h2 className="mt-2 text-3xl md:text-4xl font-bold text-brand">Join our community of support</h2>
              <p className="mt-4 text-ink/70 leading-relaxed">
                Sisi Ni Ndugu is a community-driven bereavement support group. Members commit to standing with one another during life's most difficult moments. Join us and become part of a family that shows up.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  "One-time $20 joining fee — no subscriptions",
                  "90-day probationary period",
                  "Mandatory campaign contributions when losses occur",
                  "7-day contribution deadline per campaign",
                  "Eligibility to receive support after probation",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-ink">
                    <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href="/register" size="lg">Become a Member</ButtonLink>
                <ButtonLink href="/membership" size="lg" variant="outline">Learn More</ButtonLink>
              </div>
            </div>
            <Card className="bg-sage/40 border-sage">
              <CardContent className="p-8">
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-3xl font-bold text-brand">$20</p>
                    <p className="text-sm text-ink/70 mt-1">One-time joining fee</p>
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-brand">90</p>
                    <p className="text-sm text-ink/70 mt-1">Day probationary period</p>
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-brand">7</p>
                    <p className="text-sm text-ink/70 mt-1">Day contribution deadline</p>
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-brand">$1</p>
                    <p className="text-sm text-ink/70 mt-1">Admin fee per contribution (paid by recipient)</p>
                  </div>
                </div>
                <div className="mt-6 pt-6 border-t border-sage/70">
                  <p className="text-xs text-ink/60 leading-relaxed">
                    Covered family relationships: member, spouse, child, brother, sister, mother, and father.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Community Statistics */}
      <section className="py-16 bg-brand text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-sm font-semibold text-gold uppercase tracking-wider">Our Community</p>
            <h2 className="mt-2 text-3xl md:text-4xl font-bold">Standing together in numbers</h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: "Total Members", value: totalMembers.toString() },
              { label: "Eligible Members", value: eligibleMembers.toString() },
              { label: "Total Campaigns", value: totalCampaigns.toString() },
              { label: "Total Contributions", value: formatCurrency(totalContributions) },
              { label: "Families Supported", value: familiesSupported.toString() },
            ].map((stat, i) => (
              <div key={i} className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-lg p-5 text-center">
                <p className="text-2xl md:text-3xl font-bold text-gold">{stat.value}</p>
                <p className="text-xs text-ivory/70 mt-1.5">{stat.label}</p>
              </div>
            ))}
          </div>
          <p className="text-center text-xs text-ivory/50 mt-6">
            Figures shown are illustrative mock data for prototype review.
          </p>
        </div>
      </section>

      {/* About Preview */}
      <section className="py-16 md:py-20 bg-ivory">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <Card>
              <CardContent className="p-8">
                <Image src="/logo.svg" alt="SNN logo" width={80} height={80} className="mb-4" />
                <h3 className="text-xl font-semibold text-brand mb-2">Sisi Ni Ndugu</h3>
                <p className="text-sm text-gold-dark mb-4">"We are family"</p>
                <p className="text-sm text-ink/70 leading-relaxed">
                  Founded in 2025, we are a Tanzanian bereavement support group serving Washington, DC, Maryland, and Virginia. We are nonpolitical and nonreligious, united by our Tanzanian roots and a commitment to showing up for one another in times of loss.
                </p>
              </CardContent>
            </Card>
            <div>
              <p className="text-sm font-semibold text-gold-dark uppercase tracking-wider">About SNN</p>
              <h2 className="mt-2 text-3xl md:text-4xl font-bold text-brand">A community built on compassion</h2>
              <div className="mt-6 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-brand uppercase tracking-wider">Our Mission</h3>
                  <p className="mt-1 text-sm text-ink/70 leading-relaxed">
                    To ease the financial burden of bereavement by bringing our members together to provide dependable and equitable support to eligible families.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-brand uppercase tracking-wider">Our Vision</h3>
                  <p className="mt-1 text-sm text-ink/70 leading-relaxed">
                    A connected Tanzanian community in the DMV where every member knows they can count on their community for support when they lose a loved one.
                  </p>
                </div>
              </div>
              <div className="mt-6">
                <ButtonLink href="/about" variant="outline" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Learn More About Us
                </ButtonLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Announcements */}
      <section className="py-16 md:py-20 bg-sage/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-10">
            <div>
              <p className="text-sm font-semibold text-gold-dark uppercase tracking-wider">Recent Death Announcements</p>
              <h2 className="mt-2 text-3xl md:text-4xl font-bold text-brand">In loving memory</h2>
            </div>
            <ButtonLink href="/announcements" variant="outline" rightIcon={<ArrowRight className="h-4 w-4" />}>
              All Announcements
            </ButtonLink>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {publishedAnnouncements.map((a) => (
              <AnnouncementCard key={a.id} announcement={a} />
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 md:py-20 bg-ivory">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-sm font-semibold text-gold-dark uppercase tracking-wider">Testimonials</p>
            <h2 className="mt-2 text-3xl md:text-4xl font-bold text-brand">Words from our community</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {approvedTestimonials.map((t) => (
              <Card key={t.id}>
                <CardContent>
                  <div className="text-gold text-4xl leading-none mb-2" aria-hidden="true">"</div>
                  <p className="text-sm text-ink/80 leading-relaxed italic">{t.content}</p>
                  <div className="mt-4 pt-4 border-t border-sage/70 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-sage flex items-center justify-center text-brand font-semibold text-sm">
                      {t.authorName.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-brand">{t.authorName}</p>
                      <p className="text-xs text-ink/50">SNN Member</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="text-center mt-10">
            <ButtonLink href="/testimonials" variant="outline" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Read More Testimonials
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-16 bg-brand text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-8 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold">Have questions? We're here.</h2>
              <p className="mt-3 text-ivory/80 max-w-xl">
                Reach out to learn more about membership, contributions, or how Sisi Ni Ndugu supports our community.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink href="/contact" size="lg" variant="gold">
                  Contact Us
                </ButtonLink>
                <ButtonLink href="/register" size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                  Become a Member
                </ButtonLink>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <a href="mailto:ssnindugu@gmail.com" className="bg-white/10 border border-white/15 rounded-lg p-4 hover:bg-white/15 transition-colors">
                <Mail className="h-5 w-5 text-gold mb-2" />
                <p className="text-xs text-ivory/60">Email</p>
                <p className="text-sm font-medium break-all">ssnindugu@gmail.com</p>
              </a>
              <a href="https://wa.me/13012817158" className="bg-white/10 border border-white/15 rounded-lg p-4 hover:bg-white/15 transition-colors">
                <MessageCircle className="h-5 w-5 text-gold mb-2" />
                <p className="text-xs text-ivory/60">WhatsApp</p>
                <p className="text-sm font-medium">+1 301-281-7158</p>
              </a>
              <a href="https://wa.me/12407959070" className="bg-white/10 border border-white/15 rounded-lg p-4 hover:bg-white/15 transition-colors">
                <MessageCircle className="h-5 w-5 text-gold mb-2" />
                <p className="text-xs text-ivory/60">WhatsApp</p>
                <p className="text-sm font-medium">+1 240-795-9070</p>
              </a>
              <div className="bg-white/10 border border-white/15 rounded-lg p-4">
                <Phone className="h-5 w-5 text-gold mb-2" />
                <p className="text-xs text-ivory/60">Service Area</p>
                <p className="text-sm font-medium">DC · MD · VA</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
