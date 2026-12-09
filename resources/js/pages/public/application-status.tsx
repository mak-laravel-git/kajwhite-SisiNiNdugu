import {
    ArrowLeft,
    FileSearch,
    Clock,
    CheckCircle2,
    XCircle,
} from 'lucide-react';
import React from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import Image from '@/components/snn/image';
import Link from '@/components/snn/link';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import { membershipStatusLabel, formatDate } from '@/lib/utils';

export default function ApplicationStatusPage() {
    const { user } = useAuth();
    const { data } = useStore();
    const member = user?.memberId
        ? data.members.find((m) => m.id === user.memberId)
        : null;

    return (
        <div className="min-h-screen bg-ivory">
            <header className="border-b border-sage/70 bg-white">
                <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4">
                    <Link href="/" className="flex items-center gap-2">
                        <Image
                            src="/logo.svg"
                            alt="SNN"
                            width={32}
                            height={32}
                        />
                        <span className="font-bold text-brand">
                            Sisi Ni Ndugu
                        </span>
                    </Link>
                    <Link
                        href="/login"
                        className="inline-flex items-center gap-1 text-sm text-brand hover:underline"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" /> Sign in
                    </Link>
                </div>
            </header>

            <div className="mx-auto max-w-3xl px-4 py-10">
                <div className="mb-8 text-center">
                    <FileSearch className="mx-auto mb-3 h-12 w-12 text-gold" />
                    <h1 className="text-2xl font-bold text-brand">
                        Application Status
                    </h1>
                    <p className="mt-2 text-sm text-ink/60">
                        Check the status of your membership application
                    </p>
                </div>

                {!user || !member ? (
                    <Card>
                        <CardContent className="py-10 text-center">
                            <p className="text-sm text-ink/60">
                                Sign in to view your application status.
                            </p>
                            <ButtonLink href="/login" className="mt-4">
                                Sign In
                            </ButtonLink>
                        </CardContent>
                    </Card>
                ) : (
                    <Card>
                        <CardContent className="p-6">
                            <div className="mb-4 flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-ink/60">
                                        Applicant
                                    </p>
                                    <p className="font-semibold text-brand">
                                        {member.fullName}
                                    </p>
                                </div>
                                <StatusBadge
                                    status={member.status}
                                    labelMap={membershipStatusLabel}
                                />
                            </div>
                            <dl className="grid gap-3 border-t border-sage/70 pt-4 text-sm sm:grid-cols-2">
                                <div>
                                    <dt className="text-xs text-ink/50">
                                        Submitted
                                    </dt>
                                    <dd className="text-ink">
                                        {formatDate(member.appliedAt)}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-ink/50">
                                        Membership Number
                                    </dt>
                                    <dd className="text-ink">
                                        {member.membershipNumber ??
                                            'Not yet assigned'}
                                    </dd>
                                </div>
                            </dl>

                            <div className="mt-6 space-y-3">
                                <h3 className="text-sm font-semibold text-brand">
                                    Application Progress
                                </h3>
                                {[
                                    {
                                        label: 'Application Submitted',
                                        done: true,
                                        icon: CheckCircle2,
                                    },
                                    {
                                        label: 'Under Review',
                                        done:
                                            member.status !==
                                            'pending_approval',
                                        icon: Clock,
                                    },
                                    {
                                        label: 'Decision Made',
                                        done: [
                                            'approved',
                                            'probationary',
                                            'eligible',
                                            'rejected',
                                            'removed',
                                        ].includes(member.status),
                                        icon:
                                            member.status === 'rejected'
                                                ? XCircle
                                                : CheckCircle2,
                                    },
                                ].map((s, i) => (
                                    <div
                                        key={i}
                                        className="flex items-center gap-3"
                                    >
                                        <s.icon
                                            className={`h-5 w-5 ${s.done ? 'text-success' : 'text-ink/30'}`}
                                        />
                                        <span
                                            className={`text-sm ${s.done ? 'text-ink' : 'text-ink/40'}`}
                                        >
                                            {s.label}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-6 border-t border-sage/70 pt-6">
                                <ButtonLink
                                    href="/member/dashboard"
                                    className="w-full"
                                >
                                    View Dashboard
                                </ButtonLink>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
