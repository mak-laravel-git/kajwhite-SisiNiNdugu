import { Home, Info, Users, FileText } from 'lucide-react';
import React from 'react';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';

export default function WebsiteContentPage() {
    const sections = [
        {
            label: 'Homepage',
            desc: 'Hero, headlines, content sections',
            href: '/admin/website-content/home',
            icon: Home,
        },
        {
            label: 'About Us',
            desc: 'Organization info, mission, vision',
            href: '/admin/website-content/about',
            icon: Info,
        },
        {
            label: 'Membership',
            desc: 'Membership overview and info',
            href: '/admin/website-content/membership',
            icon: Users,
        },
        {
            label: 'Legal Pages',
            desc: 'Privacy Policy, Terms & Conditions, FAQ',
            href: '/admin/website-content/legal',
            icon: FileText,
        },
    ];

    return (
        <AdminPage
            title="Website Content"
            description="Edit public website content"
        >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {sections.map((s) => (
                    <ButtonLink key={s.href} href={s.href}>
                        <Card className="h-full transition-shadow hover:shadow-md">
                            <CardContent>
                                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-brand/10 text-brand">
                                    <s.icon className="h-5 w-5" />
                                </div>
                                <h3 className="mb-1 text-sm font-semibold text-brand">
                                    {s.label}
                                </h3>
                                <p className="text-xs text-ink/60">{s.desc}</p>
                            </CardContent>
                        </Card>
                    </ButtonLink>
                ))}
            </div>
            <Card className="mt-6 bg-sage/40">
                <CardContent>
                    <p className="text-sm text-ink/70">
                        Changes made here are reflected on the public website
                        through shared frontend state. Use the role switcher to
                        view as a public visitor.
                    </p>
                </CardContent>
            </Card>
        </AdminPage>
    );
}
