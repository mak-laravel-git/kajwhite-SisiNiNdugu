import { router, useForm, usePage } from '@inertiajs/react';
import { Info, Lock, Send } from 'lucide-react';
import React from 'react';
import { store } from '@/actions/App/Http/Controllers/Member/ClaimController';
import {
    ClaimEvidenceField,
    emptyClaimEvidenceFiles,
} from '@/components/claims/claim-evidence-field';
import type { ClaimEvidenceFiles } from '@/components/claims/claim-evidence-field';
import {
    emptyZelleForm,
    ZelleFields,
    ZelleQrUpload,
} from '@/components/claims/zelle-fields';
import type { ZelleFormData } from '@/components/claims/zelle-fields';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select, Textarea } from '@/components/snn/input';
import { MemberPage } from '@/components/snn/page';
import { PHONE_PLACEHOLDER } from '@/lib/phone';
import { submitMultipart } from '@/lib/uploads';

type Props = {
    canSubmit: boolean;
    blockedReason: string | null;
    nextOfKin: { name: string; contactNumber: string };
    relationships: { value: string; label: string }[];
};

type ClaimForm = ZelleFormData & {
    deceasedName: string;
    relationship: string;
    dateOfDeath: string;
    description: string;
    nextOfKinName: string;
    nextOfKinContact: string;
    documents: ClaimEvidenceFiles;
};

export default function CreateClaimPage() {
    const { canSubmit, blockedReason, nextOfKin, relationships } =
        usePage<Props>().props;
    const form = useForm<ClaimForm>({
        deceasedName: '',
        relationship: '',
        dateOfDeath: '',
        description: '',
        nextOfKinName: nextOfKin.name,
        nextOfKinContact: nextOfKin.contactNumber,
        documents: emptyClaimEvidenceFiles(),
        ...emptyZelleForm(),
    });
    const errors = form.errors as Record<string, string | undefined>;
    const today = new Date().toISOString().slice(0, 10);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        submitMultipart(form, store.url(), {
            errorMessage: 'Please fix the highlighted fields.',
        });
    };

    return (
        <MemberPage
            title="Submit a Bereavement Claim"
            description="Submit a claim for community support after a qualifying loss"
            breadcrumbs={[
                { label: 'Dashboard', href: '/member/dashboard' },
                { label: 'Claims', href: '/member/claims' },
                { label: 'New Claim' },
            ]}
        >
            <div className="w-full">
                <Card className="mb-4 bg-sage/40">
                    <CardContent>
                        <div className="flex items-start gap-2">
                            <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
                            <div className="text-xs text-ink/70">
                                <p className="mb-1 font-semibold text-brand">
                                    Covered family relationships
                                </p>
                                <p>
                                    SNN provides bereavement support for the
                                    loss of an eligible member, spouse, child,
                                    brother, sister, mother or father. Only
                                    eligible members can file a claim.
                                </p>
                                <p className="mt-2">
                                    SNN may ask for documents to verify the
                                    claim, the relationship and your next of
                                    kin. Funds are sent to the verified next of
                                    kin.
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {!canSubmit && (
                    <Card className="mb-4 border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10">
                        <CardContent>
                            <div className="flex items-start gap-2 text-sm text-amber-900 dark:text-amber-200">
                                <Lock className="mt-0.5 h-4 w-4 flex-shrink-0" />
                                <p>{blockedReason}</p>
                            </div>
                        </CardContent>
                    </Card>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Claim Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {errors.claim && (
                            <p
                                className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300"
                                role="alert"
                            >
                                {errors.claim}
                            </p>
                        )}
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <fieldset
                                disabled={!canSubmit}
                                className="space-y-4"
                            >
                                <Input
                                    label="Deceased Person's Name"
                                    required
                                    value={form.data.deceasedName}
                                    onChange={(e) =>
                                        form.setData(
                                            'deceasedName',
                                            e.target.value,
                                        )
                                    }
                                    error={form.errors.deceasedName}
                                />
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Select
                                        label="Relationship to You"
                                        required
                                        value={form.data.relationship}
                                        onChange={(e) =>
                                            form.setData(
                                                'relationship',
                                                e.target.value,
                                            )
                                        }
                                        error={form.errors.relationship}
                                    >
                                        <option value="">Select...</option>
                                        {relationships.map((r) => (
                                            <option
                                                key={r.value}
                                                value={r.value}
                                            >
                                                {r.label}
                                            </option>
                                        ))}
                                    </Select>
                                    <Input
                                        label="Date of Death"
                                        type="date"
                                        required
                                        max={today}
                                        value={form.data.dateOfDeath}
                                        onChange={(e) =>
                                            form.setData(
                                                'dateOfDeath',
                                                e.target.value,
                                            )
                                        }
                                        error={form.errors.dateOfDeath}
                                    />
                                </div>
                                <Textarea
                                    label="Description"
                                    required
                                    rows={4}
                                    value={form.data.description}
                                    onChange={(e) =>
                                        form.setData(
                                            'description',
                                            e.target.value,
                                        )
                                    }
                                    error={form.errors.description}
                                    placeholder="Brief, respectful description of the loss..."
                                />
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Input
                                        label="Next of Kin Name"
                                        required
                                        value={form.data.nextOfKinName}
                                        onChange={(e) =>
                                            form.setData(
                                                'nextOfKinName',
                                                e.target.value,
                                            )
                                        }
                                        error={form.errors.nextOfKinName}
                                    />
                                    <Input
                                        label="Next of Kin Contact"
                                        placeholder={PHONE_PLACEHOLDER}
                                        autoComplete="tel"
                                        required
                                        value={form.data.nextOfKinContact}
                                        onChange={(e) =>
                                            form.setData(
                                                'nextOfKinContact',
                                                e.target.value,
                                            )
                                        }
                                        error={form.errors.nextOfKinContact}
                                    />
                                </div>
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
                                    hideQr
                                />
                                <ClaimEvidenceField
                                    required
                                    files={form.data.documents}
                                    onChange={(documents) =>
                                        form.setData('documents', documents)
                                    }
                                    errors={errors}
                                    extra={
                                        <ZelleQrUpload
                                            data={form.data}
                                            onChange={(key, value) =>
                                                form.setData((data) => ({
                                                    ...data,
                                                    [key]: value,
                                                }))
                                            }
                                            errors={form.errors}
                                        />
                                    }
                                />
                            </fieldset>
                            <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        router.visit('/member/claims')
                                    }
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={!canSubmit || form.processing}
                                    leftIcon={<Send className="h-4 w-4" />}
                                >
                                    {form.processing
                                        ? 'Submitting...'
                                        : 'Submit Claim'}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </MemberPage>
    );
}
