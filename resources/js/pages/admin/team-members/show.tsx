import { usePage } from '@inertiajs/react';
import { ExternalLink, Pencil, Quote } from 'lucide-react';
import React from 'react';
import { Badge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import type { AdminTeamMember } from '@/lib/types';
import { edit, index } from '@/routes/admin/team-members';

export default function ViewTeamMemberPage() {
    const { member, hasProfile } = usePage<{
        member: AdminTeamMember;
        hasProfile: boolean;
    }>().props;
    const paragraphs = member.bio ? member.bio.split(/\n{2,}/) : [];
    const focusAreas = member.focusAreas
        ? member.focusAreas.split('\n').filter(Boolean)
        : [];

    return (
        <AdminPage
            title={member.name}
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Team Members', href: index.url() },
                { label: member.name },
            ]}
            actions={
                <ButtonLink
                    href={edit.url(member.slug)}
                    size="sm"
                    leftIcon={<Pencil className="h-4 w-4" />}
                >
                    Edit
                </ButtonLink>
            }
        >
            <div className="grid w-full gap-6 lg:grid-cols-3">
                <Card>
                    <CardContent className="flex flex-col items-center gap-3 text-center">
                        {member.photoUrl ? (
                            <img
                                src={member.photoUrl}
                                alt={member.name}
                                className="h-32 w-32 rounded-full object-cover"
                            />
                        ) : (
                            <div className="flex h-32 w-32 items-center justify-center rounded-full bg-brand text-3xl font-bold text-white">
                                {member.initials}
                            </div>
                        )}
                        <h2 className="text-lg font-semibold text-brand">
                            {member.name}
                        </h2>
                        {member.role && (
                            <p className="text-sm text-gold-dark">
                                {member.role}
                            </p>
                        )}
                        <Badge
                            variant={member.isPublished ? 'success' : 'default'}
                        >
                            {member.isPublished
                                ? 'Shown on About Us'
                                : 'Hidden'}
                        </Badge>
                        {hasProfile && member.isPublished && (
                            <ButtonLink
                                href={`/about/founders/${member.slug}`}
                                variant="outline"
                                size="sm"
                                leftIcon={<ExternalLink className="h-4 w-4" />}
                            >
                                Open public profile
                            </ButtonLink>
                        )}
                    </CardContent>
                </Card>

                <div className="space-y-6 lg:col-span-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Details</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <dl className="grid gap-4 text-sm sm:grid-cols-2">
                                <Detail
                                    label="Section"
                                    value={member.sectionLabel}
                                />
                                <Detail
                                    label="Display order"
                                    value={String(member.sortOrder)}
                                />
                                <Detail label="Role" value={member.role} />
                                <Detail
                                    label="Headline"
                                    value={member.headline}
                                />
                            </dl>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Biography</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {paragraphs.length > 0 ? (
                                paragraphs.map((p) => (
                                    <p
                                        key={p}
                                        className="text-sm leading-relaxed text-ink/80"
                                    >
                                        {p}
                                    </p>
                                ))
                            ) : (
                                <p className="text-sm text-ink/60">
                                    No biography. This member shows as a name
                                    card only, with no public profile page.
                                </p>
                            )}
                            {member.quote && (
                                <blockquote className="flex gap-2 rounded-lg border-l-4 border-gold bg-sage/40 p-4 text-sm text-brand">
                                    <Quote className="h-4 w-4 flex-shrink-0 text-gold-dark" />
                                    “{member.quote}”
                                </blockquote>
                            )}
                            {focusAreas.length > 0 && (
                                <div className="flex flex-wrap gap-2 pt-1">
                                    {focusAreas.map((area) => (
                                        <Badge key={area}>{area}</Badge>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AdminPage>
    );
}

function Detail({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <dt className="text-xs font-medium text-ink/60">{label}</dt>
            <dd className="mt-0.5 text-ink">{value || '—'}</dd>
        </div>
    );
}
