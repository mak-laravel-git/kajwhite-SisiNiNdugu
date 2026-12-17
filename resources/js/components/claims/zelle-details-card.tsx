import { router, useForm } from '@inertiajs/react';
import React, { useState } from 'react';
import {
    emptyZelleForm,
    ZelleFields
    
} from '@/components/claims/zelle-fields';
import type {ZelleFormData} from '@/components/claims/zelle-fields';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { submitMultipart } from '@/lib/uploads';

export type ZelleDetails = {
    accountHolderName: string;
    zelleContact: string;
    bankName: string | null;
    relationship: string | null;
    note: string | null;
    qrUrl: string | null;
    verified: boolean;
    verifiedAt: string | null;
    fingerprint: string;
};

type Props = {
    details: ZelleDetails | null;
    updateUrl: string;
    canEdit: boolean;
    /** Admins only. */
    verifyUrl?: string;
};

export function ZelleDetailsCard({
    details,
    updateUrl,
    canEdit,
    verifyUrl,
}: Props) {
    const [editing, setEditing] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const form = useForm<ZelleFormData>(emptyZelleForm());

    const startEditing = () => {
        form.clearErrors();
        form.setData({
            zelleHolderName: details?.accountHolderName ?? '',
            zelleContact: details?.zelleContact ?? '',
            zelleBankName: details?.bankName ?? '',
            zelleRelationship: details?.relationship ?? '',
            zelleNote: details?.note ?? '',
            zelleQr: null,
        });
        setEditing(true);
    };

    const save = (e: React.FormEvent) => {
        e.preventDefault();
        submitMultipart(form, updateUrl, {
            method: 'put',
            onSuccess: () => setEditing(false),
        });
    };

    const verify = () => {
        if (!verifyUrl || !details) {
            return;
        }

        router.post(
            verifyUrl,
            { fingerprint: details.fingerprint },
            {
                preserveScroll: true,
                onStart: () => setVerifying(true),
                onFinish: () => setVerifying(false),
            },
        );
    };

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Family Zelle details</CardTitle>
                {details && (
                    <span
                        className={
                            details.verified
                                ? 'text-xs font-semibold text-success'
                                : 'text-xs font-semibold text-amber-700 dark:text-amber-300'
                        }
                    >
                        {details.verified ? 'Verified' : 'Not verified yet'}
                    </span>
                )}
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
                {editing ? (
                    <form onSubmit={save} className="space-y-4">
                        <ZelleFields
                            data={form.data}
                            onChange={(key, value) =>
                                form.setData((data) => ({
                                    ...data,
                                    [key]: value,
                                }))
                            }
                            errors={form.errors}
                            required
                        />
                        <div className="flex justify-end gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setEditing(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                size="sm"
                                disabled={form.processing}
                            >
                                {form.processing ? 'Saving...' : 'Save'}
                            </Button>
                        </div>
                    </form>
                ) : (
                    <>
                        {details ? (
                            <dl className="space-y-2">
                                {[
                                    ['Account name', details.accountHolderName],
                                    ['Zelle', details.zelleContact],
                                    ['Bank', details.bankName],
                                    ['Relationship', details.relationship],
                                    ['Note', details.note],
                                ].map(
                                    ([label, value]) =>
                                        value && (
                                            <div
                                                key={label}
                                                className="flex justify-between gap-4"
                                            >
                                                <dt className="text-ink/60">
                                                    {label}
                                                </dt>
                                                <dd className="text-right font-medium break-all">
                                                    {value}
                                                </dd>
                                            </div>
                                        ),
                                )}
                            </dl>
                        ) : (
                            <p className="text-ink/60">
                                No Zelle details have been added yet.
                            </p>
                        )}
                        {details?.qrUrl && (
                            <img
                                src={details.qrUrl}
                                alt="Zelle QR code"
                                className="max-h-56 rounded-md border border-sage/70"
                            />
                        )}
                        <p className="text-xs text-ink/50">
                            Private: seen only by SNN admins and members who
                            still owe this support, after verification.
                        </p>
                        <div className="flex justify-end gap-2">
                            {canEdit && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={startEditing}
                                >
                                    {details ? 'Edit' : 'Add Zelle details'}
                                </Button>
                            )}
                            {verifyUrl && details && !details.verified && (
                                <Button
                                    type="button"
                                    size="sm"
                                    disabled={verifying}
                                    onClick={verify}
                                >
                                    Verify
                                </Button>
                            )}
                        </div>
                    </>
                )}
            </CardContent>
        </Card>
    );
}
