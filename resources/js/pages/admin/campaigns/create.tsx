import { useForm, usePage } from '@inertiajs/react';
import { Send } from 'lucide-react';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select, Textarea } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';

type ClaimPrefill = {
    zelleStatus: 'missing' | 'unverified' | 'verified';
    id: string;
    reference: string;
    deceasedName: string;
    dateOfDeath: string;
    memberName: string;
    nextOfKinName: string;
    nextOfKinContact: string;
};

type Props = {
    claim: ClaimPrefill | null;
    defaults: {
        amountPerMemberCents: number;
        announcementAt: string;
        campaignDeadlineDays: number;
        expectedContributors: number;
    };
    collectionMethods: { value: string; label: string }[];
    visibilities: { value: string; label: string }[];
};

type FormData = {
    claimId: string;
    title: string;
    publicDescription: string;
    privateNotes: string;
    amountPerMemberCents: number;
    announcementAt: string;
    collectionMethod: string;
    authorizedDestination: string;
    visibility: string;
    publish: boolean;
};

export default function CreateCampaignPage() {
    const { claim, defaults, collectionMethods, visibilities } =
        usePage<Props>().props;

    const form = useForm<FormData>({
        claimId: claim?.id ?? '',
        title: claim ? `Support for ${claim.deceasedName}` : '',
        publicDescription: '',
        privateNotes: '',
        amountPerMemberCents: defaults.amountPerMemberCents,
        announcementAt: defaults.announcementAt,
        collectionMethod: 'direct_family',
        authorizedDestination: '',
        visibility: 'public',
        publish: true,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/admin/campaigns');
    };

    if (!claim) {
        return (
            <AdminPage title="Create Campaign">
                <Card>
                    <CardContent className="space-y-4 py-8 text-center">
                        <p className="text-sm text-ink/70">
                            Campaigns are created from an approved bereavement
                            claim. Open an approved claim and choose Create
                            campaign.
                        </p>
                        <ButtonLink href="/admin/claims" variant="outline">
                            Browse claims
                        </ButtonLink>
                    </CardContent>
                </Card>
            </AdminPage>
        );
    }

    return (
        <AdminPage
            title="Create Campaign"
            description={`From claim ${claim.reference}`}
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Campaigns', href: '/admin/campaigns' },
                { label: 'Create' },
            ]}
        >
            <form onSubmit={submit} className="mx-auto max-w-3xl space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Linked claim</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                        <p>
                            <span className="text-ink/60">Deceased:</span>{' '}
                            {claim.deceasedName}
                        </p>
                        <p>
                            <span className="text-ink/60">Date of loss:</span>{' '}
                            {claim.dateOfDeath}
                        </p>
                        <p>
                            <span className="text-ink/60">Member:</span>{' '}
                            {claim.memberName}
                        </p>
                        <p>
                            <span className="text-ink/60">Payee (NOK):</span>{' '}
                            {claim.nextOfKinName} · {claim.nextOfKinContact}
                        </p>
                        <p className="text-xs text-ink/50">
                            About {defaults.expectedContributors} approved
                            members will receive obligations on publish.
                            Deadline is {defaults.campaignDeadlineDays} days
                            after announcement.
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Campaign details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input
                            label="Title"
                            required
                            value={form.data.title}
                            onChange={(e) =>
                                form.setData('title', e.target.value)
                            }
                            error={form.errors.title}
                        />
                        <Textarea
                            label="Public description"
                            required
                            rows={4}
                            value={form.data.publicDescription}
                            onChange={(e) =>
                                form.setData(
                                    'publicDescription',
                                    e.target.value,
                                )
                            }
                            error={form.errors.publicDescription}
                        />
                        <Textarea
                            label="Private notes"
                            rows={3}
                            value={form.data.privateNotes}
                            onChange={(e) =>
                                form.setData('privateNotes', e.target.value)
                            }
                            error={form.errors.privateNotes}
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Input
                                label="Amount per member (cents)"
                                type="number"
                                required
                                value={form.data.amountPerMemberCents}
                                onChange={(e) =>
                                    form.setData(
                                        'amountPerMemberCents',
                                        Number(e.target.value),
                                    )
                                }
                                error={form.errors.amountPerMemberCents}
                            />
                            <Input
                                label="Announcement date"
                                type="date"
                                required
                                value={form.data.announcementAt}
                                onChange={(e) =>
                                    form.setData(
                                        'announcementAt',
                                        e.target.value,
                                    )
                                }
                                error={form.errors.announcementAt}
                            />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Select
                                label="Collection method"
                                value={form.data.collectionMethod}
                                onChange={(e) =>
                                    form.setData(
                                        'collectionMethod',
                                        e.target.value,
                                    )
                                }
                                error={form.errors.collectionMethod}
                            >
                                {collectionMethods.map((m) => (
                                    <option key={m.value} value={m.value}>
                                        {m.label}
                                    </option>
                                ))}
                            </Select>
                            <Select
                                label="Visibility"
                                value={form.data.visibility}
                                onChange={(e) =>
                                    form.setData('visibility', e.target.value)
                                }
                                error={form.errors.visibility}
                            >
                                {visibilities.map((v) => (
                                    <option key={v.value} value={v.value}>
                                        {v.label}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        <Textarea
                            label="Authorized destination (optional)"
                            rows={2}
                            value={form.data.authorizedDestination}
                            onChange={(e) =>
                                form.setData(
                                    'authorizedDestination',
                                    e.target.value,
                                )
                            }
                            error={form.errors.authorizedDestination}
                        />
                        {form.data.collectionMethod === 'direct_family' &&
                            claim.zelleStatus !== 'verified' && (
                                <p className="rounded-md bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                                    Members will not see where to pay until the
                                    family&apos;s Zelle details are added and
                                    verified on the claim page.
                                </p>
                            )}
                        {form.errors.claim && (
                            <p className="text-sm text-destructive">
                                {form.errors.claim}
                            </p>
                        )}
                    </CardContent>
                </Card>

                <div className="flex flex-wrap justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                            form.setData('publish', false);
                            form.post('/admin/campaigns');
                        }}
                        disabled={form.processing}
                    >
                        Save draft
                    </Button>
                    <Button
                        type="submit"
                        disabled={form.processing}
                        leftIcon={<Send className="h-4 w-4" />}
                        onClick={() => form.setData('publish', true)}
                    >
                        {form.processing ? 'Saving...' : 'Publish campaign'}
                    </Button>
                    <ButtonLink
                        href={`/admin/claims/${claim.id}`}
                        variant="ghost"
                    >
                        Cancel
                    </ButtonLink>
                </div>
            </form>
        </AdminPage>
    );
}
