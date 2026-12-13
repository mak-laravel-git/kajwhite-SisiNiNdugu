import { router, useForm, usePage } from '@inertiajs/react';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import React, { useState } from 'react';
import {
    destroy,
    store,
    update,
} from '@/actions/App/Http/Controllers/Member/FamilyController';
import { ConfirmDeleteDialog } from '@/components/admin/confirm-delete-dialog';
import { MembershipInfoLockedAlert } from '@/components/member/membership-info-locked-alert';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select } from '@/components/snn/input';
import { MemberPage } from '@/components/snn/page';

interface FamilyRow {
    id: string;
    name: string;
    relationship: string;
}

const RELATIONSHIPS = [
    { value: 'spouse', label: 'Spouse' },
    { value: 'father', label: 'Father' },
    { value: 'mother', label: 'Mother' },
    { value: 'child', label: 'Child' },
    { value: 'brother', label: 'Brother' },
    { value: 'sister', label: 'Sister' },
];

const labelFor = (value: string) =>
    RELATIONSHIPS.find((r) => r.value === value)?.label ?? value;

function FamilyForm({ row, onDone }: { row?: FamilyRow; onDone: () => void }) {
    const form = useForm({
        name: row?.name ?? '',
        relationship: row?.relationship ?? 'child',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: onDone,
        };

        if (row) {
            form.patch(update.url(Number(row.id)), options);
        } else {
            form.post(store.url(), options);
        }
    };

    return (
        <form
            onSubmit={submit}
            className="flex flex-col gap-2 rounded-md border border-brand/30 bg-sage/20 p-3 sm:flex-row sm:items-start"
        >
            <Input
                label="Name"
                value={form.data.name}
                onChange={(e) => form.setData('name', e.target.value)}
                error={form.errors.name}
                maxLength={255}
                autoFocus
                className="flex-1"
            />
            <Select
                label="Relationship"
                value={form.data.relationship}
                onChange={(e) => form.setData('relationship', e.target.value)}
                error={form.errors.relationship}
                className="sm:w-44"
            >
                {RELATIONSHIPS.map((r) => (
                    <option key={r.value} value={r.value}>
                        {r.label}
                    </option>
                ))}
            </Select>
            <div className="flex gap-2 sm:mt-6">
                <Button type="submit" size="sm" disabled={form.processing}>
                    Save
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onDone}
                    disabled={form.processing}
                >
                    Cancel
                </Button>
            </div>
        </form>
    );
}

export default function FamilyPage() {
    const {
        family,
        canEditMembershipInfo = false,
        hasPendingChangeRequest = false,
    } = usePage<{
        family: FamilyRow[];
    }>().props;
    const canEdit = canEditMembershipInfo;
    const [adding, setAdding] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    const startAdding = () => {
        setEditingId(null);
        setAdding(true);
    };

    const remove = (id: string) =>
        router.delete(destroy.url(Number(id)), { preserveScroll: true });

    return (
        <MemberPage
            title="Family Information"
            description="Your covered family members for bereavement support"
            actions={
                canEdit ? (
                    <Button
                        size="sm"
                        onClick={startAdding}
                        leftIcon={<Plus className="h-4 w-4" />}
                    >
                        Add Family Member
                    </Button>
                ) : undefined
            }
        >
            {!canEdit && (
                <MembershipInfoLockedAlert
                    hasPendingChangeRequest={hasPendingChangeRequest}
                />
            )}

            <Card>
                <CardHeader>
                    <CardTitle>Family Members</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        {canEdit && adding && (
                            <FamilyForm onDone={() => setAdding(false)} />
                        )}
                        {family.length === 0 && !(canEdit && adding) && (
                            <div className="py-10 text-center">
                                <Users className="mx-auto mb-2 h-10 w-10 text-ink/30" />
                                <p className="text-sm text-ink/60">
                                    No family members added yet.
                                </p>
                                {canEdit && (
                                    <Button
                                        onClick={startAdding}
                                        className="mt-3"
                                        leftIcon={<Plus className="h-4 w-4" />}
                                    >
                                        Add Family Member
                                    </Button>
                                )}
                            </div>
                        )}
                        {family.map((f) =>
                            canEdit && editingId === f.id ? (
                                <FamilyForm
                                    key={f.id}
                                    row={f}
                                    onDone={() => setEditingId(null)}
                                />
                            ) : (
                                <div
                                    key={f.id}
                                    className="flex items-center gap-3 rounded-md border border-sage/70 p-3"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-medium text-ink">
                                            {f.name}
                                        </p>
                                        <p className="text-xs text-ink/60">
                                            {labelFor(f.relationship)}
                                        </p>
                                    </div>
                                    {canEdit && (
                                        <>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => {
                                                    setAdding(false);
                                                    setEditingId(f.id);
                                                }}
                                                aria-label={`Edit ${f.name}`}
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                            <ConfirmDeleteDialog
                                                title="Remove family member?"
                                                description={`${f.name} will be removed from your family information.`}
                                                confirmLabel="Remove"
                                                onConfirm={() => remove(f.id)}
                                            >
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-error hover:bg-error-soft"
                                                    aria-label={`Remove ${f.name}`}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </ConfirmDeleteDialog>
                                        </>
                                    )}
                                </div>
                            ),
                        )}
                    </div>
                    <div className="mt-6 rounded-md bg-sage/40 p-4">
                        <p className="text-xs text-ink/70">
                            <strong>
                                Covered relationships for bereavement support:
                            </strong>{' '}
                            Spouse, Child, Brother, Sister, Mother, Father. Add
                            only family members you have. You can have one
                            spouse, one father and one mother.
                            {canEdit
                                ? ' Press Save to keep your changes.'
                                : ''}
                        </p>
                    </div>
                </CardContent>
            </Card>
        </MemberPage>
    );
}
