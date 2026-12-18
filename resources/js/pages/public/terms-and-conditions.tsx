import { usePage } from '@inertiajs/react';
import { FileText } from 'lucide-react';
import React from 'react';
import { PublicLayout } from '@/components/public/public-layout';
import { Card, CardContent } from '@/components/snn/card';
import { useOrganization } from '@/hooks/use-organization';

export default function TermsPage() {
    const organization = useOrganization();
    const { annualFee } = usePage().props.snnPolicy;

    const sections = [
        {
            title: 'Membership and Eligibility',
            body: `Membership in Sisi Ni Ndugu is open to members of the Tanzanian community residing in Washington DC, Maryland, and Virginia. Specific geographic eligibility restrictions are being finalized.

To become a member, you must complete the registration form, pay the annual membership fee of $${annualFee}, and complete a 90-day probationary period that starts on the approval date. A late annual fee or contribution starts a new 90-day probationary period. During the probationary period, new members must make all required campaign contributions to become fully eligible.

Membership numbers are assigned sequentially after administrative approval. Pending applicants can access their dashboards but do not receive membership numbers or eligible-member benefits until approved.`,
        },
        {
            title: 'Bereavement Support',
            body: `SNN provides bereavement support when an eligible member experiences the loss of:
• The eligible member themselves
• The member's spouse
• The member's child
• The member's brother
• The member's sister
• The member's mother
• The member's father

When a qualifying loss occurs, the member (or administrator) submits a bereavement claim. After administrative review and approval, a campaign is created and members are invited to contribute. Verified contributions are collected and distributed to the verified next of kin of the bereaved family.

The exact claim submission process and required documentation are being finalized with the client.`,
        },
        {
            title: 'Contributions and Administrative Fee',
            body: `Contributions to bereavement campaigns are mandatory for members. The required contribution amount is set by administrators for each campaign and may be based on the number of eligible members.

The contribution deadline is seven days after the campaign announcement. Partial payments are not supported. Only one required contribution per member per campaign is permitted.

The recipient of bereavement funds is required to pay a $1 administrative fee for each verified member contribution received. This fee is the responsibility of the fund recipient, not the contributing members.

Example: If 250 members contribute $20 each, the total collected is $5,000. The administrative fee is $250, leaving $4,750 for distribution (if the fee is deducted from collected funds). The settlement method is configurable and pending client confirmation.`,
        },
        {
            title: 'Removal and Reapplication',
            body: `Missing a required contribution may result in membership removal. For missed contributions, removal is an explicit administrative decision and is not automatic.

A membership is suspended when the annual fee is not paid by its due date, and permanently removed if the fee is still unpaid 30 days after that date. Only an administrator can restore it, after the unpaid fee and the current year's fee are paid.

Members removed for missed contributions must wait 90 days before reapplying. After the waiting period, a new application may be submitted and will be reviewed by administrators.

Administrators may also terminate membership for suspected fraudulent claims, in accordance with the organization's policies. Terminated members will be notified of the reason and any applicable next steps.`,
        },
        {
            title: 'Member Portal and Privacy',
            body: `Members can access the member portal to view their membership status, contributions, receipts, claims, and announcements. Members can only access their own records.

The member portal uses simulated route guards and localStorage for this prototype. These are not production security mechanisms. Actual security, authorization, authentication, encryption, and data protection will be implemented separately during future backend development.

Members are responsible for keeping their login credentials confidential.`,
        },
        {
            title: 'Updates and Questions',
            body: `These Terms & Conditions may be updated from time to time. Members will be notified of material changes through the member portal.

For questions about these Terms & Conditions, please contact us at:
Email: ${organization.email}
WhatsApp: ${organization.phones.join(' or ')}`,
        },
    ];

    return (
        <PublicLayout>
            <section className="bg-brand py-12 text-white">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <FileText className="mb-3 h-10 w-10 text-gold" />
                    <h1 className="text-3xl font-bold md:text-4xl">
                        Terms & Conditions
                    </h1>
                    <p className="mt-2 text-sm text-ivory/70">
                        Effective date: Configurable — pending client
                        confirmation
                    </p>
                </div>
            </section>

            <section className="bg-ivory py-10">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <Card className="mb-6 bg-sage/40">
                        <CardContent>
                            <p className="text-sm text-ink/70">
                                These Terms & Conditions govern membership in
                                Sisi Ni Ndugu. By registering, you agree to
                                these terms. Certain business rules remain
                                configurable pending final confirmation from the
                                organization.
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
