import { HelpCircle } from 'lucide-react';
import React from 'react';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import { index } from '@/routes/admin/faqs';

export default function LegalContentPage() {
    return (
        <AdminPage
            title="Legal & FAQ Content"
            description="Privacy Policy and Terms are static; FAQs are managed separately"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Website Content', href: '/admin/website-content' },
                { label: 'Legal' },
            ]}
        >
            <Card className="mb-4 bg-sage/40">
                <CardContent>
                    <p className="text-xs text-ink/70">
                        Privacy Policy and Terms &amp; Conditions content is
                        managed directly in the page files.
                    </p>
                </CardContent>
            </Card>
            <Card>
                <CardContent className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <HelpCircle className="h-5 w-5 text-brand" />
                        <p className="text-sm text-ink/80">
                            FAQs are now saved in the database. Add, edit or
                            remove them from the FAQs page.
                        </p>
                    </div>
                    <ButtonLink href={index.url()} size="sm">
                        Manage FAQs
                    </ButtonLink>
                </CardContent>
            </Card>
        </AdminPage>
    );
}
