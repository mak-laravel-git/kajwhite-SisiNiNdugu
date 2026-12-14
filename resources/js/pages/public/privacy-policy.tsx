import { ShieldCheck } from 'lucide-react';
import React from 'react';
import { PublicLayout } from '@/components/public/public-layout';
import { Card, CardContent } from '@/components/snn/card';
import { useOrganization } from '@/hooks/use-organization';

export default function PrivacyPolicyPage() {
    const organization = useOrganization();

    const sections = [
        {
            title: 'Information We Collect',
            body: `When you register for membership, we collect personal information including your full name, email address, phone number, country, state, and city. We also collect family information you provide, such as your next of kin details and covered family member names.

When you submit contributions, we collect payment reference information you choose to provide. When you submit a bereavement claim, we collect information about the deceased and supporting documentation metadata.

We collect contact form submissions when you reach out to us through the website.`,
        },
        {
            title: 'How We Use Your Information',
            body: `We use your information to:
• Process and review your membership application
• Communicate with you about your membership status
• Track your campaign contributions and provide receipts
• Notify you of new bereavement campaigns and announcements
• Verify bereavement claims and distribute funds appropriately
• Respond to your inquiries and provide support
• Maintain transparent records as required for community accountability`,
        },
        {
            title: 'Who Can Access Your Information',
            body: `Access to member information is restricted to:
• You, for your own records
• Authorized administrators of Sisi Ni Ndugu for the purpose of managing membership, contributions, claims, and distributions

We do not sell, rent, or share your personal information with third parties. Member-specific contribution and claim details are not shown to other members. Public information, such as death announcements, is published only with administrative approval.`,
        },
        {
            title: 'How We Protect and Retain Information',
            body: `In this prototype, your information is stored locally in your browser and is not transmitted to any external server. In the production system, member data will be protected using industry-standard security practices.

We retain member information for as long as your membership is active and for a reasonable period thereafter to maintain organizational records. Specific retention policies will be finalized with the client.`,
        },
        {
            title: 'Your Privacy Choices',
            body: `You have the right to:
• Review and update your personal information through the member portal
• Request correction of inaccurate information
• Request that we limit the use of certain personal details
• Contact us with privacy concerns or questions

To exercise any of these rights, please contact us using the information below.`,
        },
        {
            title: 'Changes to This Policy',
            body: `We may update this Privacy Policy from time to time to reflect changes in our practices or for legal reasons. When we make material changes, we will notify members through the member portal. The effective date below indicates when the policy was last revised.`,
        },
        {
            title: 'Privacy Contact',
            body: `For privacy questions or concerns, contact us at:
Email: ${organization.email}
WhatsApp: ${organization.phones.join(' or ')}`,
        },
    ];

    return (
        <PublicLayout>
            <section className="bg-brand py-12 text-white">
                <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                    <ShieldCheck className="mb-3 h-10 w-10 text-gold" />
                    <h1 className="text-3xl font-bold md:text-4xl">
                        Privacy Policy
                    </h1>
                    <p className="mt-2 text-sm text-ivory/70">
                        Effective date: Configurable — pending client
                        confirmation
                    </p>
                </div>
            </section>

            <section className="bg-ivory py-10">
                <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                    <Card className="mb-6 bg-sage/40">
                        <CardContent>
                            <p className="text-sm text-ink/70">
                                This privacy policy describes how Sisi Ni Ndugu
                                handles member information. In this prototype,
                                all data is stored locally in your browser and
                                is not transmitted to any external server.
                            </p>
                        </CardContent>
                    </Card>
                    <div className="space-y-6">
                        {sections.map((s, i) => (
                            <Card key={i}>
                                <CardContent>
                                    <h2 className="mb-3 text-lg font-semibold text-brand">
                                        {i + 1}. {s.title}
                                    </h2>
                                    <div className="text-sm leading-relaxed whitespace-pre-line text-ink/80">
                                        {s.body}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
