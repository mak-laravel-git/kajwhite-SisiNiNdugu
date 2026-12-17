import { useForm } from '@inertiajs/react';
import React, { useState } from 'react';
import {
    deactivate,
    reactivate,
} from '@/actions/App/Http/Controllers/Admin/FamilyMemberController';
import { FamilyChangeList } from '@/components/family-change-list';
import type { FamilyChange } from '@/components/family-change-list';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Textarea } from '@/components/snn/input';
import { Modal } from '@/components/snn/modal';
import { formatDate } from '@/lib/utils';

export type FamilyRecord = {
    id: string;
    name: string;
    relationship: string;
    inactiveAt: string | null;
    inactiveReason: string | null;
};

/** Current family records and their complete change history. */
export function FamilyHistoryPanel({
    memberId,
    records,
    history,
}: {
    memberId: string;
    records: FamilyRecord[];
    history: FamilyChange[];
}) {
    const [target, setTarget] = useState<FamilyRecord | null>(null);
    const form = useForm({ reason: '' });

    const close = () => {
        setTarget(null);
        form.reset();
        form.clearErrors();
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!target) {
            return;
        }

        const action = target.inactiveAt ? reactivate : deactivate;

        form.post(
            action.url({
                member: Number(memberId),
                familyMember: Number(target.id),
            }),
            { preserveScroll: true, onSuccess: close },
        );
    };

    // A refused reactivation (slot already taken) comes back on "relationship".
    const errors = form.errors as Record<string, string | undefined>;

    return (
        <div className="grid gap-4 lg:grid-cols-2">
            <Card>
                <CardHeader>
                    <CardTitle>Family records</CardTitle>
                </CardHeader>
                <CardContent>
                    {records.length === 0 ? (
                        <p className="text-sm text-ink/50">
                            No family members.
                        </p>
                    ) : (
                        <ul className="space-y-2 text-sm">
                            {records.map((record) => (
                                <li
                                    key={record.id}
                                    className="flex items-center justify-between gap-3 rounded-md border border-sage/70 p-3"
                                >
                                    <div className="min-w-0">
                                        <p className="font-medium text-ink">
                                            {record.name}
                                        </p>
                                        <p className="text-ink/60 capitalize">
                                            {record.relationship}
                                        </p>
                                        {record.inactiveAt && (
                                            <p className="text-error">
                                                Inactive since{' '}
                                                {formatDate(record.inactiveAt)}:{' '}
                                                {record.inactiveReason}
                                            </p>
                                        )}
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setTarget(record)}
                                    >
                                        {record.inactiveAt
                                            ? 'Reactivate'
                                            : 'Mark inactive'}
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Change history</CardTitle>
                </CardHeader>
                <CardContent>
                    {history.length === 0 ? (
                        <p className="text-sm text-ink/50">
                            No history recorded.
                        </p>
                    ) : (
                        <FamilyChangeList changes={history} />
                    )}
                </CardContent>
            </Card>

            <Modal
                open={target !== null}
                onClose={close}
                title={
                    target?.inactiveAt
                        ? `Reactivate ${target.name}?`
                        : `Mark ${target?.name ?? ''} inactive?`
                }
                description="The record and its history are kept."
            >
                <form onSubmit={submit} className="space-y-4">
                    <Textarea
                        label="Reason"
                        required
                        value={form.data.reason}
                        onChange={(e) => form.setData('reason', e.target.value)}
                        error={errors.reason ?? errors.relationship}
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={close}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Confirm
                        </Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
