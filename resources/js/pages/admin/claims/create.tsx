import { router, useForm, usePage } from '@inertiajs/react';
import { Send } from 'lucide-react';
import React from 'react';
import { store } from '@/actions/App/Http/Controllers/Admin/ClaimController';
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
import { AdminPage } from '@/components/snn/page';
import { PHONE_PLACEHOLDER } from '@/lib/phone';
import { submitMultipart } from '@/lib/uploads';
import { membershipStatusLabel } from '@/lib/utils';

type MemberOption = {
    id: string;
    fullName: string;
    membershipNumber: number;
    status?: string;
    membershipStatus?: string;
    eligibilityStatus?: string;
    nextOfKin: { name: string; contactNumber: string };
};

type Props = {
    members: MemberOption[];
    relationships: { value: string; label: string }[];
};

type ClaimForm = ZelleFormData & {
    memberId: string;
    deceasedName: string;
    relationship: string;
    dateOfDeath: string;
    description: string;
    nextOfKinName: string;
    nextOfKinContact: string;
    documents: ClaimEvidenceFiles;
};

export default function CreateClaimPage() {
    const { members, relationships } = usePage<Props>().props;
    const form = useForm<ClaimForm>({
        memberId: '',
        deceasedName: '',
        relationship: 'spouse',
        dateOfDeath: '',
        description: '',
        nextOfKinName: '',
        nextOfKinContact: '',
        documents: emptyClaimEvidenceFiles(),
        ...emptyZelleForm(),
    });
    const errors = form.errors as Record<string, string | undefined>;
    const today = new Date().toISOString().slice(0, 10);

    const chooseMember = (memberId: string) => {
        const member = members.find((m) => m.id === memberId);

        // Default the payee to the member's registered next of kin.
        form.setData((data) => ({
            ...data,
            memberId,
            nextOfKinName: member?.nextOfKin.name ?? '',
            nextOfKinContact: member?.nextOfKin.contactNumber ?? '',
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        submitMultipart(form, store.url(), {
            errorMessage: 'Please fix the highlighted fields.',
        });
    };

    return (
        <AdminPage
            title="Create Claim (Admin)"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Claims', href: '/admin/claims' },
                { label: 'Create' },
            ]}
        >
            <div className="w-full">
                <Card>
                    <CardHeader>
                        <CardTitle>New Claim</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <Select
                                label="Member"
                                required
                                value={form.data.memberId}
                                onChange={(e) => chooseMember(e.target.value)}
                                error={form.errors.memberId}
                            >
                                <option value="">Select member...</option>
                                {members.map((m) => (
                                    <option key={m.id} value={m.id}>
                                        {m.fullName} (#{m.membershipNumber}) ·{' '}
                                        {membershipStatusLabel[
                                            m.membershipStatus ?? m.status
                                        ] ??
                                            m.membershipStatus ??
                                            m.status}
                                    </option>
                                ))}
                            </Select>
                            <Input
                                label="Deceased Person's Name"
                                required
                                value={form.data.deceasedName}
                                onChange={(e) =>
                                    form.setData('deceasedName', e.target.value)
                                }
                                error={form.errors.deceasedName}
                            />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Select
                                    label="Relationship"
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
                                    {relationships.map((r) => (
                                        <option key={r.value} value={r.value}>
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
                                    form.setData('description', e.target.value)
                                }
                                error={form.errors.description}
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
                                hideQr
                            />
                            <ClaimEvidenceField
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
                            <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        router.visit('/admin/claims')
                                    }
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                    leftIcon={<Send className="h-4 w-4" />}
                                >
                                    {form.processing
                                        ? 'Creating...'
                                        : 'Create Claim'}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
