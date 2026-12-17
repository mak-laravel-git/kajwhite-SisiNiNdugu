import { useForm, usePage } from '@inertiajs/react';
import { Save } from 'lucide-react';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Textarea } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Table, TableCell, TableRow } from '@/components/snn/table';
import { formatCurrency, formatDate } from '@/lib/utils';

type Revision = {
    id: string;
    oldAmountCents: number;
    newAmountCents: number;
    oldDueAt: string | null;
    newDueAt: string | null;
    reason: string | null;
    changedBy: string | null;
    changedAt: string;
};

type Props = {
    campaign: {
        id: string;
        title: string;
        status: string;
        amountPerMemberCents: number;
        dueAt: string | null;
    };
    history: Revision[];
    today: string;
};

/** Deadlines are whole days stored in UTC. */
const day = (iso: string | null) =>
    formatDate(iso, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
    });

export default function EditCampaignPage() {
    const { campaign, history, today } = usePage<Props>().props;
    const form = useForm({
        dueDate: campaign.dueAt?.slice(0, 10) ?? '',
        reason: '',
    });
    const errors = form.errors as Partial<Record<string, string>>;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            dueDate: data.dueDate,
            reason: data.reason,
        }));
        form.put(`/admin/campaigns/${campaign.id}`);
    };

    return (
        <AdminPage
            title="Edit deadline"
            description={campaign.title}
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Campaigns', href: '/admin/campaigns' },
                {
                    label: campaign.title,
                    href: `/admin/campaigns/${campaign.id}`,
                },
                { label: 'Edit' },
            ]}
        >
            <form onSubmit={submit} className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Payment deadline</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {errors.campaign && (
                            <p className="text-sm text-error">
                                {errors.campaign}
                            </p>
                        )}
                        <Input
                            label="Payment deadline"
                            type="date"
                            min={today}
                            required
                            value={form.data.dueDate}
                            onChange={(e) =>
                                form.setData('dueDate', e.target.value)
                            }
                            error={errors.dueDate}
                        />
                        <Textarea
                            label="Reason for the change (optional)"
                            rows={2}
                            maxLength={500}
                            value={form.data.reason}
                            onChange={(e) =>
                                form.setData('reason', e.target.value)
                            }
                            error={errors.reason}
                        />
                        <p className="rounded-md bg-sage/40 p-3 text-xs text-ink/70">
                            The campaign goal and each member&apos;s amount
                            cannot be changed. Members are notified of a new
                            deadline, and suspensions that already happened are
                            not reversed.
                        </p>
                        <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                            <ButtonLink
                                href={`/admin/campaigns/${campaign.id}`}
                                variant="outline"
                            >
                                Cancel
                            </ButtonLink>
                            <Button
                                type="submit"
                                disabled={form.processing}
                                leftIcon={<Save className="h-4 w-4" />}
                            >
                                Save Changes
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </form>

            {history.length > 0 && (
                <Card className="mt-6">
                    <CardHeader>
                        <CardTitle>Change history</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table
                            headers={['Changed', 'Amount', 'Deadline', 'By']}
                        >
                            {history.map((revision) => (
                                <TableRow key={revision.id}>
                                    <TableCell className="text-xs text-ink/60">
                                        {formatDate(revision.changedAt)}
                                        {revision.reason && (
                                            <span className="block">
                                                {revision.reason}
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {formatCurrency(
                                            revision.oldAmountCents / 100,
                                        )}{' '}
                                        →{' '}
                                        {formatCurrency(
                                            revision.newAmountCents / 100,
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {day(revision.oldDueAt)} →{' '}
                                        {day(revision.newDueAt)}
                                    </TableCell>
                                    <TableCell className="text-xs">
                                        {revision.changedBy ?? '—'}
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
