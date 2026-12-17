import { usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    DollarSign,
    CalendarClock,
    Users,
    AlertTriangle,
    RotateCcw,
    HeartHandshake,
} from 'lucide-react';
import React from 'react';
import { PublicLayout } from '@/components/public/public-layout';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { usePortalHome } from '@/hooks/use-portal-home';

export default function MembershipPage() {
    const { isGuest } = usePortalHome();
    const { annualFee } = usePage().props.snnPolicy;
    const benefits = [
        'Financial support from the community during a qualifying bereavement',
        'Connection to a compassionate, trusted Tanzanian community in DMV',
        'Transparent contribution tracking and receipt system',
        'Member portal with campaign updates and announcement notifications',
        'Eligibility to receive funds after completing the 90-day probationary period',
        'Voting participation in community decisions (proposed)',
    ];

    const eligibility = [
        'Member of the Tanzanian community',
        'Resident of Washington DC, Maryland, or Virginia only',
        `Pay the $${annualFee} annual membership fee before administrative approval, then renew it every year`,
        'Complete a 90-day probationary period starting from the first fee payment date',
        'Commitment to making all required campaign contributions',
    ];

    const covered = [
        'Eligible registered member',
        "Member's spouse",
        "Member's child",
        "Member's brother",
        "Member's sister",
        "Member's mother",
        "Member's father",
    ];

    return (
        <PublicLayout flushFooter>
            <section className="bg-brand py-16 text-white md:py-20">
                <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
                    <p className="text-sm font-semibold tracking-wider text-gold uppercase">
                        Membership
                    </p>
                    <h1 className="mt-2 text-4xl font-bold md:text-5xl">
                        Join the SNN family
                    </h1>
                    <p className="mx-auto mt-3 max-w-2xl text-lg text-ivory/80">
                        Become part of a community that shows up for one another
                        during life's most difficult moments.
                    </p>
                </div>
            </section>

            {/* Overview */}
            <section className="bg-ivory py-16 md:py-20">
                <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                    <p className="text-lg leading-relaxed text-ink/80">
                        Sisi Ni Ndugu is a community-driven bereavement support
                        group. Members pay a ${annualFee} annual membership fee
                        and commit to contributing to bereavement campaigns when
                        a fellow member experiences a qualifying loss. After a
                        90-day probationary period and meeting all contribution
                        requirements, members become eligible to receive
                        support.
                    </p>
                    <div className="mt-8 grid gap-4 sm:grid-cols-3">
                        <Card>
                            <CardContent className="text-center">
                                <DollarSign className="mx-auto mb-2 h-8 w-8 text-gold" />
                                <p className="text-2xl font-bold text-brand">
                                    ${annualFee}
                                </p>
                                <p className="mt-1 text-xs text-ink/60">
                                    Annual membership fee
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardContent className="text-center">
                                <CalendarClock className="mx-auto mb-2 h-8 w-8 text-gold" />
                                <p className="text-2xl font-bold text-brand">
                                    90 Days
                                </p>
                                <p className="mt-1 text-xs text-ink/60">
                                    Probationary period
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardContent className="text-center">
                                <CalendarClock className="mx-auto mb-2 h-8 w-8 text-gold" />
                                <p className="text-2xl font-bold text-brand">
                                    7 Days
                                </p>
                                <p className="mt-1 text-xs text-ink/60">
                                    Contribution deadline
                                </p>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </section>

            {/* Eligibility */}
            <section className="bg-sage/30 py-16">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="grid gap-8 lg:grid-cols-2">
                        <div>
                            <h2 className="mb-4 text-2xl font-bold text-brand md:text-3xl">
                                Eligibility Requirements
                            </h2>
                            <ul className="space-y-3">
                                {eligibility.map((item, i) => (
                                    <li
                                        key={i}
                                        className="flex items-start gap-2.5 text-sm text-ink"
                                    >
                                        <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-success" />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div>
                            <h2 className="mb-4 text-2xl font-bold text-brand md:text-3xl">
                                Membership Benefits
                            </h2>
                            <ul className="space-y-3">
                                {benefits.map((item, i) => (
                                    <li
                                        key={i}
                                        className="flex items-start gap-2.5 text-sm text-ink"
                                    >
                                        <HeartHandshake className="mt-0.5 h-5 w-5 flex-shrink-0 text-gold" />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* Registration process */}
            <section className="bg-ivory py-16 md:py-20">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="mx-auto mb-12 max-w-2xl text-center">
                        <h2 className="text-3xl font-bold text-brand md:text-4xl">
                            Registration Process
                        </h2>
                        <p className="mt-2 text-ink/70">
                            Five simple steps to become a member
                        </p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        {[
                            {
                                title: 'Personal Info',
                                desc: 'Provide your name, contact, and address',
                            },
                            {
                                title: 'Next of Kin',
                                desc: 'Designate a next of kin for fund distribution',
                            },
                            {
                                title: 'Family Info',
                                desc: 'List covered family members',
                            },
                            {
                                title: 'Review Policies',
                                desc: 'Acknowledge membership terms and policies',
                            },
                            {
                                title: 'Submit & Pay',
                                desc: `Submit application and pay the $${annualFee} annual fee`,
                            },
                        ].map((step, i) => (
                            <Card key={i}>
                                <CardContent>
                                    <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                                        {i + 1}
                                    </div>
                                    <h3 className="mb-1 text-sm font-semibold text-brand">
                                        {step.title}
                                    </h3>
                                    <p className="text-xs leading-relaxed text-ink/60">
                                        {step.desc}
                                    </p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            </section>

            {/* Covered family relationships */}
            <section className="bg-sage/30 py-16">
                <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                    <div className="mb-10 text-center">
                        <Users className="mx-auto mb-3 h-10 w-10 text-gold" />
                        <h2 className="text-3xl font-bold text-brand md:text-4xl">
                            Covered Family Relationships
                        </h2>
                        <p className="mt-2 text-ink/70">
                            SNN provides bereavement support for the loss of:
                        </p>
                    </div>
                    <div className="mx-auto grid max-w-3xl gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {covered.map((rel, i) => (
                            <div
                                key={i}
                                className="flex items-center gap-3 rounded-lg border border-sage/70 bg-card p-4"
                            >
                                <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-success" />
                                <span className="text-sm font-medium text-ink">
                                    {rel}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Removal & reapplication */}
            <section className="bg-ivory py-16 md:py-20">
                <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                    <div className="grid gap-6 md:grid-cols-2">
                        <Card className="border-l-4 border-l-warning">
                            <CardContent>
                                <AlertTriangle className="mb-3 h-8 w-8 text-warning" />
                                <h3 className="mb-2 text-lg font-semibold text-brand">
                                    Membership Removal
                                </h3>
                                <p className="text-sm leading-relaxed text-ink/70">
                                    Missing a required contribution may result
                                    in membership removal. Removal is an
                                    administrative decision — not automatic.
                                    Administrators review each case individually
                                    before any action is taken.
                                </p>
                            </CardContent>
                        </Card>
                        <Card className="border-l-4 border-l-info">
                            <CardContent>
                                <RotateCcw className="mb-3 h-8 w-8 text-info" />
                                <h3 className="mb-2 text-lg font-semibold text-brand">
                                    Reapplication
                                </h3>
                                <p className="text-sm leading-relaxed text-ink/70">
                                    Members removed for missed contributions
                                    must wait 90 days before reapplying. After
                                    the waiting period, a new application may be
                                    submitted and will be reviewed by
                                    administrators.
                                </p>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </section>

            {/* CTA */}
            {isGuest && (
                <section className="bg-sage/30 py-16 text-ink">
                    <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
                        <h2 className="text-3xl font-bold text-brand md:text-4xl">
                            Ready to join?
                        </h2>
                        <p className="mx-auto mt-3 max-w-xl text-ink/70">
                            Become a member of Sisi Ni Ndugu and stand with our
                            community.
                        </p>
                        <div className="mt-6 flex flex-wrap justify-center gap-3">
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
                            >
                                Member Login
                            </ButtonLink>
                        </div>
                    </div>
                </section>
            )}
        </PublicLayout>
    );
}
