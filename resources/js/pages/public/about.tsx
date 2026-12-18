import { usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Heart,
    Eye,
    Scale,
    Users,
    ShieldCheck,
    HandHeart,
} from 'lucide-react';
import React from 'react';
import { PublicLayout } from '@/components/public/public-layout';
import { Card, CardContent } from '@/components/snn/card';
import Image from '@/components/snn/image';
import Link from '@/components/snn/link';
import { useOrganization } from '@/hooks/use-organization';
import type { TeamMemberCard } from '@/lib/types';

export default function AboutPage() {
    const organization = useOrganization();
    const { founders, communitySupport } = usePage<{
        founders: TeamMemberCard[];
        communitySupport: TeamMemberCard[];
    }>().props;
    const values = [
        {
            icon: Heart,
            title: 'Compassionate',
            desc: 'We show up with empathy and care for our members and their families during their most difficult moments.',
        },
        {
            icon: Scale,
            title: 'Transparent & Accountable',
            desc: 'We handle every contribution and distribution with full transparency and clear accountability.',
        },
        {
            icon: Users,
            title: 'Community-Driven',
            desc: 'We are led by and serve the Tanzanian community, united by shared roots and shared purpose.',
        },
        {
            icon: ShieldCheck,
            title: 'Nonpolitical & Nonreligious',
            desc: 'We welcome all members of the Tanzanian community regardless of political or religious affiliation.',
        },
        {
            icon: HandHeart,
            title: 'Family-Oriented',
            desc: "We treat every member as family — 'Sisi Ni Ndugu' means 'We are family.'",
        },
        {
            icon: Eye,
            title: 'Trustworthy',
            desc: 'We earn and protect the trust of our community through honesty and integrity.',
        },
    ];

    return (
        <PublicLayout>
            <section className="bg-brand py-16 text-white md:py-20">
                <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
                    <Image
                        src={organization.logoUrl}
                        alt="SNN logo"
                        width={120}
                        height={80}
                        className="mx-auto mb-4 h-20 w-auto rounded-lg bg-white p-2"
                    />
                    <p className="text-sm font-semibold tracking-wider text-gold uppercase">
                        About Us
                    </p>
                    <h1 className="mt-2 text-4xl font-bold md:text-5xl">
                        Sisi Ni Ndugu
                    </h1>
                    <p className="mt-3 text-lg text-gold">"We are family"</p>
                </div>
            </section>

            <section className="bg-ivory py-16 md:py-20">
                <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                    <p className="text-lg leading-relaxed text-ink/80">
                        Sisi Ni Ndugu means "We are family." Founded in 2025, we
                        are a Tanzanian bereavement support group serving
                        Washington, DC, Maryland, and Virginia. We are
                        nonpolitical and nonreligious, united by our Tanzanian
                        roots and a commitment to showing up for one another in
                        times of loss.
                    </p>
                    <p className="mt-4 text-lg leading-relaxed text-ink/80">
                        When an eligible member experiences a qualifying loss,
                        our members contribute together, and the funds go
                        directly to the next of kin.
                    </p>
                </div>
            </section>

            <section className="bg-sage/30 py-16">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="grid gap-6 md:grid-cols-2">
                        <Card className="border-l-4 border-l-gold">
                            <CardContent>
                                <p className="text-sm font-semibold tracking-wider text-gold-dark uppercase">
                                    Our Mission
                                </p>
                                <p className="mt-3 text-lg leading-relaxed text-ink/80">
                                    To ease the financial burden of bereavement
                                    by bringing our members together to provide
                                    dependable and equitable support to eligible
                                    families.
                                </p>
                            </CardContent>
                        </Card>
                        <Card className="border-l-4 border-l-gold">
                            <CardContent>
                                <p className="text-sm font-semibold tracking-wider text-gold-dark uppercase">
                                    Our Vision
                                </p>
                                <p className="mt-3 text-lg leading-relaxed text-ink/80">
                                    A connected Tanzanian community in the DMV
                                    where every member knows they can count on
                                    their community for support when they lose a
                                    loved one.
                                </p>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </section>

            <section className="bg-ivory py-16 md:py-20">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="mx-auto mb-12 max-w-2xl text-center">
                        <p className="text-sm font-semibold tracking-wider text-gold-dark uppercase">
                            Our Values
                        </p>
                        <h2 className="mt-2 text-3xl font-bold text-brand md:text-4xl">
                            What we stand for
                        </h2>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {values.map((v, i) => (
                            <Card key={i}>
                                <CardContent>
                                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-brand/10 text-brand">
                                        <v.icon className="h-6 w-6" />
                                    </div>
                                    <h3 className="mb-2 text-base font-semibold text-brand">
                                        {v.title}
                                    </h3>
                                    <p className="text-sm leading-relaxed text-ink/70">
                                        {v.desc}
                                    </p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            </section>

            <section className="bg-sage/30 py-16 md:py-20">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="mx-auto mb-12 max-w-2xl text-center">
                        <p className="text-sm font-semibold tracking-wider text-gold-dark uppercase">
                            Our Founders
                        </p>
                        <h2 className="mt-2 text-3xl font-bold text-brand md:text-4xl">
                            The people behind SNN
                        </h2>
                    </div>
                    <div className="mx-auto grid max-w-3xl gap-6 sm:grid-cols-2">
                        {founders.map((founder) => (
                            <Link
                                key={founder.slug}
                                href={`/about/founders/${founder.slug}`}
                                className="group block rounded-lg focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:outline-none"
                            >
                                <Card className="h-full transition-shadow group-hover:shadow-md">
                                    <CardContent className="text-center">
                                        {founder.photoUrl ? (
                                            <Image
                                                src={founder.photoUrl}
                                                alt={founder.name}
                                                width={96}
                                                height={96}
                                                className="mx-auto mb-4 h-24 w-24 rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-brand text-2xl font-bold text-white">
                                                {founder.initials}
                                            </div>
                                        )}
                                        <h3 className="text-lg font-semibold text-brand">
                                            {founder.name}
                                        </h3>
                                        <p className="text-sm text-gold-dark">
                                            {founder.role}
                                        </p>
                                        {founder.bio[0] && (
                                            <p className="mt-3 line-clamp-3 text-sm text-ink/70">
                                                {founder.bio[0]}
                                            </p>
                                        )}
                                        <p className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand group-hover:underline">
                                            View profile{' '}
                                            <ArrowRight className="h-4 w-4" />
                                        </p>
                                    </CardContent>
                                </Card>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {communitySupport.length > 0 && (
                <section className="py-16 md:py-20">
                    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                        <div className="mx-auto mb-10 max-w-2xl text-center">
                            <p className="text-sm font-semibold tracking-wider text-gold-dark uppercase">
                                Community Member Support
                            </p>
                            <h2 className="mt-2 text-3xl font-bold text-brand md:text-4xl">
                                Community Member Support
                            </h2>
                        </div>
                        <div className="mx-auto grid max-w-4xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {communitySupport.map((member) => {
                                const card = (
                                    <Card className="h-full transition-shadow group-hover:shadow-md">
                                        <CardContent className="text-center">
                                            {member.photoUrl ? (
                                                <Image
                                                    src={member.photoUrl}
                                                    alt={member.name}
                                                    width={96}
                                                    height={96}
                                                    className="mx-auto mb-4 h-24 w-24 rounded-full object-cover"
                                                />
                                            ) : (
                                                <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-brand text-2xl font-bold text-white">
                                                    {member.initials}
                                                </div>
                                            )}
                                            <h3 className="text-lg font-semibold text-brand">
                                                {member.name}
                                            </h3>
                                            {member.role && (
                                                <p className="text-sm text-gold-dark">
                                                    {member.role}
                                                </p>
                                            )}
                                            {member.hasProfile && (
                                                <p className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand group-hover:underline">
                                                    View profile{' '}
                                                    <ArrowRight className="h-4 w-4" />
                                                </p>
                                            )}
                                        </CardContent>
                                    </Card>
                                );

                                return member.hasProfile ? (
                                    <Link
                                        key={member.slug}
                                        href={`/about/founders/${member.slug}`}
                                        className="group block rounded-lg focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:outline-none"
                                    >
                                        {card}
                                    </Link>
                                ) : (
                                    <div key={member.slug} className="group">
                                        {card}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>
            )}

            <section className="bg-ivory py-16 md:py-20">
                <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                    <div className="mx-auto mb-10 max-w-2xl text-center">
                        <p className="text-sm font-semibold tracking-wider text-gold-dark uppercase">
                            How We Support Families
                        </p>
                        <h2 className="mt-2 text-3xl font-bold text-brand md:text-4xl">
                            Standing with our members
                        </h2>
                    </div>
                    <div className="space-y-4">
                        {[
                            'When an eligible member experiences the loss of a covered family member, the SNN community is notified.',
                            'Members contribute together via Zelle within the seven-day campaign window.',
                            'Verified contributions are collected and tracked transparently.',
                            'Funds are distributed to the verified next of kin of the bereaved family.',
                            'A small administrative fee of $1 per verified contribution supports the operations of the organization.',
                        ].map((step, i) => (
                            <div
                                key={i}
                                className="flex items-start gap-4 rounded-lg border border-sage/70 bg-card p-5"
                            >
                                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                                    {i + 1}
                                </div>
                                <p className="pt-1 text-sm leading-relaxed text-ink/80">
                                    {step}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
