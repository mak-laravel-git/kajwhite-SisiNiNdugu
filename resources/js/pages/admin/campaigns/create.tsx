import { useForm, usePage } from '@inertiajs/react';
import { Send } from 'lucide-react';
import { useState } from 'react';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select, Textarea } from '@/components/snn/input';
import { ConfirmDialog } from '@/components/snn/modal';
import { AdminPage } from '@/components/snn/page';
import { formatCurrency } from '@/lib/utils';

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

type Account = {
    recipientName: string | null;
    handle: string | null;
    bankName: string | null;
    hasQr: boolean;
};

type Props = {
    accounts: { snn: Account | null; family: Account | null };
    claim: ClaimPrefill | null;
    defaults: {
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
    goal: string;
    announcementAt: string;
    collectionMethod: string;
    authorizedDestination: string;
    visibility: string;
};

/** What members will be shown once the campaign is published. */
function PayerAccountPreview({
    direct,
    account,
    verified,
    claimId,
}: {
    direct: boolean;
    account: Account | null;
    verified: boolean;
    claimId: string;
}) {
    const warning = direct
        ? account === null
            ? 'The claim has no family Zelle details. Add and verify them on the claim page, or members will not see where to pay.'
            : verified
              ? null
              : 'Not verified yet. Members will not see these details until you verify them on the claim page.'
        : account === null
          ? "SNN's account is not set up yet, so members will not see where to pay. Add it in payment settings."
          : null;

    return (
        <div className="space-y-2 rounded-md border border-sage/70 p-3 text-sm">
            <p className="font-medium text-ink">
                Members will pay into{' '}
                {direct ? "the family's account" : "SNN's account"}
            </p>
            {account && (
                <dl className="space-y-1">
                    {[
                        ['Name', account.recipientName],
                        ['Zelle', account.handle],
                        ['Bank', account.bankName],
                        ['QR code', account.hasQr ? 'Added' : null],
                    ].map(
                        ([label, value]) =>
                            value && (
                                <div key={label} className="flex gap-2">
                                    <dt className="text-ink/60">{label}:</dt>
                                    <dd className="break-all">{value}</dd>
                                </div>
                            ),
                    )}
                </dl>
            )}
            {warning && (
                <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                    {warning}
                </p>
            )}
            <ButtonLink
                href={
                    direct
                        ? `/admin/claims/${claimId}`
                        : '/admin/settings/payment'
                }
                size="sm"
                variant="outline"
            >
                {direct ? 'Open claim' : 'Payment settings'}
            </ButtonLink>
        </div>
    );
}

export default function CreateCampaignPage() {
    const { accounts, claim, defaults, collectionMethods, visibilities } =
        usePage<Props>().props;

    const form = useForm<FormData>({
        claimId: claim?.id ?? '',
        title: claim ? `Support for ${claim.deceasedName}` : '',
        publicDescription: '',
        privateNotes: '',
        goal: '',
        announcementAt: defaults.announcementAt,
        collectionMethod: 'direct_family',
        authorizedDestination: '',
        visibility: 'public',
    });

    const [confirming, setConfirming] = useState<'publish' | 'draft' | null>(
        null,
    );
    const errors = form.errors as Partial<Record<string, string>>;
    const goalCents = Math.round(Number(form.data.goal) * 100);
    const members = defaults.expectedContributors;
    // Rounded up to the next cent, as the server does.
    const shareCents = members > 0 ? Math.ceil(goalCents / members) : 0;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        setConfirming('publish');
    };

    const save = () => {
        form.transform(({ goal, ...data }) => ({
            ...data,
            goalAmountCents: Math.round(Number(goal) * 100),
            publish: confirming === 'publish',
        }));
        form.post('/admin/campaigns', { onFinish: () => setConfirming(null) });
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
                                label="Campaign goal (USD)"
                                type="number"
                                min="1"
                                max="1000000"
                                step="0.01"
                                required
                                value={form.data.goal}
                                onChange={(e) =>
                                    form.setData('goal', e.target.value)
                                }
                                error={errors.goalAmountCents}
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
                        <div className="space-y-1 rounded-md bg-sage/40 p-3 text-sm">
                            <p className="font-medium text-ink">
                                {goalCents > 0 && members > 0
                                    ? `${formatCurrency(goalCents / 100)} ÷ ${members} members = ${formatCurrency(shareCents / 100)} each`
                                    : `${members} approved members will share the goal (the bereaved member is not counted).`}
                            </p>
                            <p className="text-ink/70">
                                Note: the goal cannot be changed after the
                                campaign is created. Each member&apos;s amount
                                is fixed when it is published, and members who
                                join later are not included.
                            </p>
                        </div>
                        {errors.campaign && (
                            <p className="text-sm text-destructive">
                                {errors.campaign}
                            </p>
                        )}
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
                        <PayerAccountPreview
                            direct={
                                form.data.collectionMethod === 'direct_family'
                            }
                            account={
                                form.data.collectionMethod === 'direct_family'
                                    ? accounts.family
                                    : accounts.snn
                            }
                            verified={claim.zelleStatus === 'verified'}
                            claimId={claim.id}
                        />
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
                        onClick={(e) => {
                            if (e.currentTarget.form?.reportValidity()) {
                                setConfirming('draft');
                            }
                        }}
                        disabled={form.processing}
                    >
                        Save draft
                    </Button>
                    <Button
                        type="submit"
                        disabled={form.processing}
                        leftIcon={<Send className="h-4 w-4" />}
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
            <ConfirmDialog
                open={confirming !== null}
                onClose={() => setConfirming(null)}
                onConfirm={save}
                title={
                    confirming === 'publish'
                        ? 'Publish with this goal?'
                        : 'Save draft with this goal?'
                }
                description={`Goal ${formatCurrency(goalCents / 100)}, about ${formatCurrency(shareCents / 100)} from each of ${members} members. The goal cannot be changed afterwards.`}
                confirmLabel={
                    confirming === 'publish' ? 'Publish' : 'Save draft'
                }
            />
        </AdminPage>
    );
}
