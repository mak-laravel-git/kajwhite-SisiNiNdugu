import { usePage } from '@inertiajs/react';
import {
    HeartHandshake,
    Users,
    Gift,
    ArrowRight,
    CheckCircle2,
    Phone,
    Mail,
    MessageCircle,
    ShieldCheck,
} from 'lucide-react';
import React from 'react';
import { AnnouncementCard } from '@/components/public/announcement-card';
import { CampaignCard } from '@/components/public/campaign-card';
import type { PublicCampaignSummary } from '@/components/public/campaign-card';
import { PublicLayout } from '@/components/public/public-layout';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import Image from '@/components/snn/image';
import { useOrganization, whatsAppUrl } from '@/hooks/use-organization';
import { usePortalHome } from '@/hooks/use-portal-home';
import type { PublicTestimonial, PublishedAnnouncement } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';

export default function HomePage() {
    const organization = useOrganization();
    const { isGuest, dashboardHref } = usePortalHome();

    const {
        announcements,
        testimonials,
        campaigns: activeCampaigns,
        stats,
    } = usePage<{
        announcements: PublishedAnnouncement[];
        testimonials: PublicTestimonial[];
        campaigns: PublicCampaignSummary[];
        stats: {
            members: number;
            eligibleMembers: number;
            campaigns: number;
            collectedCents: number;
            familiesSupported: number;
        };
    }>().props;

    const { annualFee } = usePage().props.snnPolicy;
    const howItWorks = [
        {
            icon: Users,
            title: 'Become a Member',
            desc: `Complete the simple registration and pay the $${annualFee} annual membership fee.`,
        },
        {
            icon: ShieldCheck,
            title: 'Complete Requirements',
            desc: 'Finish your 90-day probationary period and meet all contribution requirements.',
        },
        {
            icon: Gift,
            title: 'Contribute to Campaigns',
            desc: 'When a fellow member experiences a loss, contribute via Zelle within 7 days.',
        },
        {
            icon: HeartHandshake,
            title: 'Receive Support',
            desc: 'When eligible, the community stands with you and your family in difficult times.',
        },
    ];

    return (
        <PublicLayout flushFooter>
            {/* Hero */}
            <section className="relative overflow-hidden bg-gradient-to-br from-brand via-brand-700 to-brand-800 text-white">
                <div className="absolute inset-0 opacity-10" aria-hidden="true">
                    <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-gold blur-3xl" />
                    <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-gold blur-3xl" />
                </div>
                <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
                    <div className="grid items-center gap-8 lg:grid-cols-2">
                        <div>
                            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-sm font-medium backdrop-blur-sm sm:px-5 sm:py-2 sm:text-base">
                                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-gold" />
                                Serving the Tanzanian community in DMV
                            </div>
                            <h1 className="text-4xl leading-tight font-bold tracking-tight md:text-5xl lg:text-6xl">
                                Together,{' '}
                                <span className="text-gold">
                                    We Are Family.
                                </span>
                            </h1>
                            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ivory/80">
                                Standing together to support our Tanzanian
                                community through life's most difficult moments.
                            </p>
                            <div className="mt-8 flex flex-wrap gap-3">
                                {isGuest ? (
                                    <>
                                        <ButtonLink
                                            href="/register"
                                            size="lg"
                                            variant="gold"
                                        >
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
                                    </>
                                ) : (
                                    <ButtonLink
                                        href={dashboardHref}
                                        size="lg"
                                        variant="gold"
                                    >
                                        Go to Dashboard
                                    </ButtonLink>
                                )}
                            </div>
                            <p className="mt-4 text-xs text-ivory/60">
                                ${annualFee} annual membership fee · 90-day
                                probation
                            </p>
                        </div>
                        <div className="hidden justify-center lg:flex">
                            <div className="relative">
                                <div className="flex h-72 w-72 items-center justify-center rounded-3xl border border-white/20 bg-white p-6 shadow-xl">
                                    <Image
                                        src={organization.logoUrl}
                                        alt={organization.name}
                                        width={240}
                                        height={160}
                                        className="h-auto w-full"
                                    />
                                </div>
                                <div className="absolute -right-4 -bottom-4 max-w-[200px] rounded-lg bg-card p-4 text-brand shadow-xl">
                                    <p className="text-xs font-semibold">
                                        Umoja Wetu ndio Udugu Wetu
                                    </p>
                                    <p className="mt-1 text-[10px] text-ink/60">
                                        Our unity is our brotherhood
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* How It Works */}
            <section className="bg-ivory py-16 md:py-20">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="mx-auto mb-12 max-w-2xl text-center">
                        <p className="text-sm font-semibold tracking-wider text-gold-dark uppercase">
                            How It Works
                        </p>
                        <h2 className="mt-2 text-3xl font-bold text-brand md:text-4xl">
                            Standing together, step by step
                        </h2>
                        <p className="mt-3 text-ink/70">
                            Sisi Ni Ndugu brings our community together to
                            provide dependable support when families need it
                            most.
                        </p>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        {howItWorks.map((step, i) => (
                            <Card key={i} className="relative">
                                <CardContent>
                                    <div className="absolute -top-3 -right-3 flex h-8 w-8 items-center justify-center rounded-full bg-gold text-sm font-bold text-white">
                                        {i + 1}
                                    </div>
                                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-brand/10 text-brand">
                                        <step.icon className="h-6 w-6" />
                                    </div>
                                    <h3 className="mb-2 text-base font-semibold text-brand">
                                        {step.title}
                                    </h3>
                                    <p className="text-sm leading-relaxed text-ink/70">
                                        {step.desc}
                                    </p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            </section>

            {/* Active Campaigns */}
            <section className="bg-sage/30 py-16 md:py-20">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <p className="text-sm font-semibold tracking-wider text-gold-dark uppercase">
                                Bereavement Campaigns
                            </p>
                            <h2 className="mt-2 text-3xl font-bold text-brand md:text-4xl">
                                Active community support
                            </h2>
                            <p className="mt-2 max-w-2xl text-ink/70">
                                When a member experiences a qualifying loss, the
                                community comes together. View active campaigns
                                and contribute.
                            </p>
                        </div>
                        <ButtonLink
                            href="/campaigns"
                            variant="outline"
                            rightIcon={<ArrowRight className="h-4 w-4" />}
                        >
                            All Campaigns
                        </ButtonLink>
                    </div>
                    {activeCampaigns.length > 0 ? (
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {activeCampaigns.map((c) => (
                                <CampaignCard key={c.id} campaign={c} />
                            ))}
                        </div>
                    ) : (
                        <Card>
                            <CardContent className="py-12 text-center text-ink/60">
                                No active campaigns at this time. Please check
                                back later.
                            </CardContent>
                        </Card>
                    )}
                </div>
            </section>

            {/* Membership Section */}
            <section className="bg-ivory py-16 md:py-20">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="grid items-center gap-12 lg:grid-cols-2">
                        <div>
                            <p className="text-sm font-semibold tracking-wider text-gold-dark uppercase">
                                Membership
                            </p>
                            <h2 className="mt-2 text-3xl font-bold text-brand md:text-4xl">
                                Join our community of support
                            </h2>
                            <p className="mt-4 leading-relaxed text-ink/70">
                                Sisi Ni Ndugu is a community-driven bereavement
                                support group. Members commit to standing with
                                one another during life's most difficult
                                moments. Join us and become part of a family
                                that shows up.
                            </p>
                            <ul className="mt-6 space-y-3">
                                {[
                                    `$${annualFee} annual membership fee, due by January 31`,
                                    '90-day probationary period',
                                    'Mandatory campaign contributions when losses occur',
                                    '7-day contribution deadline per campaign',
                                    'Eligibility to receive support after probation',
                                ].map((item, i) => (
                                    <li
                                        key={i}
                                        className="flex items-start gap-2.5 text-sm text-ink"
                                    >
                                        <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-success" />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                            <div className="mt-8 flex flex-wrap gap-3">
                                {isGuest && (
                                    <ButtonLink href="/register" size="lg">
                                        Become a Member
                                    </ButtonLink>
                                )}
                                <ButtonLink
                                    href="/membership"
                                    size="lg"
                                    variant="outline"
                                >
                                    Learn More
                                </ButtonLink>
                            </div>
                        </div>
                        <Card className="border-sage bg-sage/40">
                            <CardContent className="p-8">
                                <div className="grid grid-cols-2 gap-6">
                                    <div>
                                        <p className="text-3xl font-bold text-brand">
                                            ${annualFee}
                                        </p>
                                        <p className="mt-1 text-sm text-ink/70">
                                            Annual membership fee
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-3xl font-bold text-brand">
                                            90
                                        </p>
                                        <p className="mt-1 text-sm text-ink/70">
                                            Day probationary period
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-3xl font-bold text-brand">
                                            7
                                        </p>
                                        <p className="mt-1 text-sm text-ink/70">
                                            Day contribution deadline
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-3xl font-bold text-brand">
                                            $1
                                        </p>
                                        <p className="mt-1 text-sm text-ink/70">
                                            Admin fee per contribution (paid by
                                            recipient)
                                        </p>
                                    </div>
                                </div>
                                <div className="mt-6 border-t border-sage/70 pt-6">
                                    <p className="text-xs leading-relaxed text-ink/60">
                                        Covered family relationships: member,
                                        spouse, child, brother, sister, mother,
                                        and father.
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </section>

            {/* Community Statistics */}
            <section className="bg-brand py-16 text-white">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="mx-auto mb-10 max-w-2xl text-center">
                        <p className="text-sm font-semibold tracking-wider text-gold uppercase">
                            Our Community
                        </p>
                        <h2 className="mt-2 text-3xl font-bold md:text-4xl">
                            Standing together in numbers
                        </h2>
                    </div>
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                        {[
                            {
                                label: 'Total Members',
                                value: stats.members.toString(),
                            },
                            {
                                label: 'Eligible Members',
                                value: stats.eligibleMembers.toString(),
                            },
                            {
                                label: 'Total Campaigns',
                                value: stats.campaigns.toString(),
                            },
                            {
                                label: 'Total Contributions',
                                value: formatCurrency(
                                    stats.collectedCents / 100,
                                ),
                            },
                            {
                                label: 'Families Supported',
                                value: stats.familiesSupported.toString(),
                            },
                        ].map((stat, i) => (
                            <div
                                key={i}
                                className="rounded-lg border border-white/15 bg-white/10 p-5 text-center backdrop-blur-sm"
                            >
                                <p className="text-2xl font-bold text-gold md:text-3xl">
                                    {stat.value}
                                </p>
                                <p className="mt-1.5 text-xs text-ivory/70">
                                    {stat.label}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* About Preview */}
            <section className="bg-ivory py-16 md:py-20">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="grid items-center gap-12 lg:grid-cols-2">
                        <Card>
                            <CardContent className="p-8">
                                <Image
                                    src={organization.logoUrl}
                                    alt={organization.name}
                                    width={144}
                                    height={96}
                                    className="mb-4 box-content h-24 w-auto rounded-lg p-0.5 dark:bg-white"
                                />
                                <h3 className="mb-2 text-xl font-semibold text-brand">
                                    Sisi Ni Ndugu
                                </h3>
                                <p className="mb-4 text-sm text-gold-dark">
                                    "We are family"
                                </p>
                                <p className="text-sm leading-relaxed text-ink/70">
                                    Founded in 2025, we are a Tanzanian
                                    bereavement support group serving
                                    Washington, DC, Maryland, and Virginia. We
                                    are nonpolitical and nonreligious, united by
                                    our Tanzanian roots and a commitment to
                                    showing up for one another in times of loss.
                                </p>
                            </CardContent>
                        </Card>
                        <div>
                            <p className="text-sm font-semibold tracking-wider text-gold-dark uppercase">
                                About SNN
                            </p>
                            <h2 className="mt-2 text-3xl font-bold text-brand md:text-4xl">
                                A community built on compassion
                            </h2>
                            <div className="mt-6 space-y-4">
                                <div>
                                    <h3 className="text-sm font-semibold tracking-wider text-brand uppercase">
                                        Our Mission
                                    </h3>
                                    <p className="mt-1 text-sm leading-relaxed text-ink/70">
                                        To ease the financial burden of
                                        bereavement by bringing our members
                                        together to provide dependable and
                                        equitable support to eligible families.
                                    </p>
                                </div>
                                <div>
                                    <h3 className="text-sm font-semibold tracking-wider text-brand uppercase">
                                        Our Vision
                                    </h3>
                                    <p className="mt-1 text-sm leading-relaxed text-ink/70">
                                        A connected Tanzanian community in the
                                        DMV where every member knows they can
                                        count on their community for support
                                        when they lose a loved one.
                                    </p>
                                </div>
                            </div>
                            <div className="mt-6">
                                <ButtonLink
                                    href="/about"
                                    variant="outline"
                                    rightIcon={
                                        <ArrowRight className="h-4 w-4" />
                                    }
                                >
                                    Learn More About Us
                                </ButtonLink>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Recent Announcements */}
            <section
                className="bg-sage/30 py-16 md:py-20"
                hidden={announcements.length === 0}
            >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <p className="text-sm font-semibold tracking-wider text-gold-dark uppercase">
                                Recent Death Announcements
                            </p>
                            <h2 className="mt-2 text-3xl font-bold text-brand md:text-4xl">
                                In loving memory
                            </h2>
                        </div>
                        <ButtonLink
                            href="/announcements"
                            variant="outline"
                            rightIcon={<ArrowRight className="h-4 w-4" />}
                        >
                            All Announcements
                        </ButtonLink>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {announcements.map((a) => (
                            <AnnouncementCard key={a.id} announcement={a} />
                        ))}
                    </div>
                </div>
            </section>

            {/* Testimonials */}
            <section
                className="bg-ivory py-16 md:py-20"
                hidden={testimonials.length === 0}
            >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="mx-auto mb-12 max-w-2xl text-center">
                        <p className="text-sm font-semibold tracking-wider text-gold-dark uppercase">
                            Testimonials
                        </p>
                        <h2 className="mt-2 text-3xl font-bold text-brand md:text-4xl">
                            Words from our community
                        </h2>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {testimonials.map((t) => (
                            <Card key={t.id}>
                                <CardContent>
                                    <div
                                        className="mb-2 text-4xl leading-none text-gold"
                                        aria-hidden="true"
                                    >
                                        "
                                    </div>
                                    <p className="text-sm leading-relaxed text-ink/80 italic">
                                        {t.content}
                                    </p>
                                    <div className="mt-4 flex items-center gap-3 border-t border-sage/70 pt-4">
                                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sage text-sm font-semibold text-brand">
                                            {t.authorName.charAt(0)}
                                        </div>
                                        <div>
                                            <p className="text-sm font-semibold text-brand">
                                                {t.authorName}
                                            </p>
                                            <p className="text-xs text-ink/50">
                                                SNN Member
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                    <div className="mt-10 text-center">
                        <ButtonLink
                            href="/testimonials"
                            variant="outline"
                            rightIcon={<ArrowRight className="h-4 w-4" />}
                        >
                            Read More Testimonials
                        </ButtonLink>
                    </div>
                </div>
            </section>

            {/* Contact CTA */}
            <section className="bg-sage/30 py-16 text-ink">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="grid items-center gap-8 lg:grid-cols-2">
                        <div>
                            <h2 className="text-3xl font-bold text-brand md:text-4xl">
                                Have questions? We're here.
                            </h2>
                            <p className="mt-3 max-w-xl text-ink/70">
                                Reach out to learn more about membership,
                                contributions, or how Sisi Ni Ndugu supports our
                                community.
                            </p>
                            <div className="mt-6 flex flex-wrap gap-3">
                                <ButtonLink
                                    href="/contact"
                                    size="lg"
                                    variant="gold"
                                >
                                    Contact Us
                                </ButtonLink>
                                {isGuest && (
                                    <ButtonLink
                                        href="/register"
                                        size="lg"
                                        variant="outline"
                                    >
                                        Become a Member
                                    </ButtonLink>
                                )}
                            </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <a
                                href={`mailto:${organization.email}`}
                                className="rounded-lg border border-sage/70 bg-card p-4 transition-colors hover:border-brand/40"
                            >
                                <Mail className="mb-2 h-5 w-5 text-gold" />
                                <p className="text-xs text-ink/60">Email</p>
                                <p className="text-sm font-medium break-all">
                                    {organization.email}
                                </p>
                            </a>
                            {organization.phones.map((phone) => (
                                <a
                                    key={phone}
                                    href={whatsAppUrl(phone)}
                                    className="rounded-lg border border-sage/70 bg-card p-4 transition-colors hover:border-brand/40"
                                >
                                    <MessageCircle className="mb-2 h-5 w-5 text-gold" />
                                    <p className="text-xs text-ink/60">
                                        WhatsApp
                                    </p>
                                    <p className="text-sm font-medium">
                                        {phone}
                                    </p>
                                </a>
                            ))}
                            <div className="rounded-lg border border-sage/70 bg-card p-4">
                                <Phone className="mb-2 h-5 w-5 text-gold" />
                                <p className="text-xs text-ink/60">
                                    Service Area
                                </p>
                                <p className="text-sm font-medium">
                                    DC · MD · VA
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
