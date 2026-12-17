import { router, usePage } from '@inertiajs/react';
import { StatusBadge } from '@/components/snn/badge';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import { Table, TableCell, TableRow } from '@/components/snn/table';
import { formatCurrency, formatDate } from '@/lib/utils';

type Campaign = {
    id: string;
    claimId: string | null;
    title: string;
    deceasedName: string;
    publicDescription: string;
    privateNotes: string | null;
    goalAmountCents: number | null;
    amountPerMemberCents: number;
    dateOfLoss: string | null;
    announcementAt: string | null;
    dueAt: string | null;
    expectedContributors: number;
    collectionMethod: string;
    authorizedDestination: string | null;
    visibility: string;
    status: string;
};

type Obligation = {
    id: string;
    memberName: string;
    membershipNumber: number | null;
    amountDueCents: number;
    status: string;
};

type Props = {
    campaign: Campaign;
    obligations: Obligation[];
    zelleStatus: 'missing' | 'unverified' | 'verified';
    snnAccountSetUp: boolean;
};

const STATUS_LABELS: Record<string, string> = {
    draft: 'Draft',
    published: 'Published',
    closed: 'Closed',
    archived: 'Archived',
    unpaid: 'Unpaid',
    submitted: 'Submitted',
    paid: 'Paid',
    rejected: 'Rejected',
    overdue: 'Overdue',
};

export default function AdminCampaignShowPage() {
    const { campaign, obligations, zelleStatus, snnAccountSetUp } =
        usePage<Props>().props;

    return (
        <AdminPage
            title={campaign.title}
            description={`In memory of ${campaign.deceasedName}`}
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Campaigns', href: '/admin/campaigns' },
                { label: campaign.title },
            ]}
            actions={
                <div className="flex gap-2">
                    {campaign.status === 'draft' && (
                        <Button
                            size="sm"
                            onClick={() =>
                                router.post(
                                    `/admin/campaigns/${campaign.id}/publish`,
                                )
                            }
                        >
                            Publish
                        </Button>
                    )}
                    {campaign.status === 'published' && (
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                                router.post(
                                    `/admin/campaigns/${campaign.id}/close`,
                                )
                            }
                        >
                            Close
                        </Button>
                    )}
                    {campaign.status === 'published' && (
                        <ButtonLink
                            href={`/admin/campaigns/${campaign.id}/edit`}
                            size="sm"
                            variant="outline"
                        >
                            Edit deadline
                        </ButtonLink>
                    )}
                    {campaign.claimId && (
                        <ButtonLink
                            href={`/admin/claims/${campaign.claimId}`}
                            size="sm"
                            variant="ghost"
                        >
                            View claim
                        </ButtonLink>
                    )}
                </div>
            }
        >
            {campaign.collectionMethod === 'direct_family' &&
                zelleStatus !== 'verified' && (
                    <p
                        className="mb-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
                        role="alert"
                    >
                        {zelleStatus === 'missing'
                            ? 'The claim has no family Zelle details, so members cannot see where to pay. Add them on the claim page.'
                            : "The family's Zelle details are not verified, so members cannot see where to pay. Verify them on the claim page."}
                    </p>
                )}
            {campaign.collectionMethod === 'snn' && !snnAccountSetUp && (
                <p
                    className="mb-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
                    role="alert"
                >
                    SNN&apos;s account is not set up, so members cannot see
                    where to pay. Add it in Settings → Payment.
                </p>
            )}
            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Campaign</CardTitle>
                        <StatusBadge
                            status={campaign.status}
                            labelMap={STATUS_LABELS}
                        />
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <p className="whitespace-pre-line text-ink/80">
                            {campaign.publicDescription}
                        </p>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {campaign.goalAmountCents !== null && (
                                <p>
                                    <span className="text-ink/60">Goal:</span>{' '}
                                    {formatCurrency(
                                        campaign.goalAmountCents / 100,
                                    )}
                                </p>
                            )}
                            <p>
                                <span className="text-ink/60">
                                    Per member
                                    {campaign.status === 'draft'
                                        ? ' (estimated)'
                                        : ''}
                                    :
                                </span>{' '}
                                {formatCurrency(
                                    campaign.amountPerMemberCents / 100,
                                )}
                            </p>
                            <p>
                                <span className="text-ink/60">Deadline:</span>{' '}
                                {formatDate(campaign.dueAt)}
                            </p>
                            <p>
                                <span className="text-ink/60">
                                    Date of loss:
                                </span>{' '}
                                {formatDate(campaign.dateOfLoss)}
                            </p>
                            <p>
                                <span className="text-ink/60">
                                    Contributors:
                                </span>{' '}
                                {campaign.expectedContributors}
                            </p>
                            <p>
                                <span className="text-ink/60">Collection:</span>{' '}
                                {campaign.collectionMethod}
                            </p>
                            <p>
                                <span className="text-ink/60">Visibility:</span>{' '}
                                {campaign.visibility}
                            </p>
                        </div>
                        {campaign.privateNotes && (
                            <p className="rounded-md bg-sage/40 p-3 text-xs">
                                Private notes: {campaign.privateNotes}
                            </p>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Obligations</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-ink/70">
                            {obligations.length} member obligation
                            {obligations.length === 1 ? '' : 's'}
                        </p>
                    </CardContent>
                </Card>
            </div>

            {obligations.length > 0 && (
                <Card className="mt-6">
                    <CardHeader>
                        <CardTitle>Member obligations</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table headers={['Member', '#', 'Amount', 'Status']}>
                            {obligations.map((o) => (
                                <TableRow key={o.id}>
                                    <TableCell className="text-sm font-medium">
                                        {o.memberName}
                                    </TableCell>
                                    <TableCell className="text-xs text-ink/60">
                                        {o.membershipNumber ?? '—'}
                                    </TableCell>
                                    <TableCell>
                                        {formatCurrency(o.amountDueCents / 100)}
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge
                                            status={o.status}
                                            labelMap={STATUS_LABELS}
                                        />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </Table>
                    </CardContent>
                </Card>
            )}
        </AdminPage>
    );
}
