import { Send } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select, Textarea } from '@/components/snn/input';
import { useRouter } from '@/components/snn/navigation';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import type { Claim } from '@/lib/types';
import { generateId } from '@/lib/utils';

export default function CreateClaimPage() {
    const router = useRouter();
    const { user } = useAuth();
    const { data, dispatch } = useStore();
    const toast = useToast();
    const [form, setForm] = useState({
        memberId: '',
        deceasedName: '',
        relationship: 'spouse',
        dateOfDeath: '',
        description: '',
        nextOfKinName: '',
        nextOfKinContact: '',
    });
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (
            !form.memberId ||
            !form.deceasedName ||
            !form.dateOfDeath ||
            !form.description
        ) {
            toast.error('Please complete all required fields');

            return;
        }

        setSubmitting(true);
        setTimeout(() => {
            const claimId = generateId('cl');
            const now = new Date().toISOString();
            const newClaim: Claim = {
                id: claimId,
                claimReference: `SNN-CL-${String(data.claims.length + 1).padStart(3, '0')}`,
                memberId: form.memberId,
                deceasedName: form.deceasedName,
                relationship: form.relationship as any,
                dateOfDeath: form.dateOfDeath,
                description: form.description,
                nextOfKinName: form.nextOfKinName,
                nextOfKinContact: form.nextOfKinContact,
                supportingDocuments: [],
                status: 'submitted',
                adminNotes: 'Created by administrator',
                submittedAt: now,
                relatedCampaignId: null,
                timeline: [
                    {
                        date: now,
                        event: 'Claim created by admin',
                        actor: user!.name,
                    },
                ],
            };
            dispatch({ type: 'ADD_CLAIM', claim: newClaim });
            toast.success('Claim created');
            router.push(`/admin/claims/${claimId}`);
        }, 500);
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
            <div className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>New Claim</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <Select
                                label="Member"
                                required
                                value={form.memberId}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        memberId: e.target.value,
                                    })
                                }
                            >
                                <option value="">Select member...</option>
                                {data.members
                                    .filter((m) => m.status === 'eligible')
                                    .map((m) => (
                                        <option key={m.id} value={m.id}>
                                            {m.fullName} (#{m.membershipNumber})
                                        </option>
                                    ))}
                            </Select>
                            <Input
                                label="Deceased Person's Name"
                                required
                                value={form.deceasedName}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        deceasedName: e.target.value,
                                    })
                                }
                            />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Select
                                    label="Relationship"
                                    value={form.relationship}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            relationship: e.target.value,
                                        })
                                    }
                                >
                                    <option value="spouse">Spouse</option>
                                    <option value="child">Child</option>
                                    <option value="brother">Brother</option>
                                    <option value="sister">Sister</option>
                                    <option value="mother">Mother</option>
                                    <option value="father">Father</option>
                                    <option value="self">Self</option>
                                </Select>
                                <Input
                                    label="Date of Death"
                                    type="date"
                                    required
                                    value={form.dateOfDeath}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            dateOfDeath: e.target.value,
                                        })
                                    }
                                />
                            </div>
                            <Textarea
                                label="Description"
                                required
                                rows={4}
                                value={form.description}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        description: e.target.value,
                                    })
                                }
                            />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Input
                                    label="Next of Kin Name"
                                    value={form.nextOfKinName}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            nextOfKinName: e.target.value,
                                        })
                                    }
                                />
                                <Input
                                    label="Next of Kin Contact"
                                    value={form.nextOfKinContact}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            nextOfKinContact: e.target.value,
                                        })
                                    }
                                />
                            </div>
                            <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => router.push('/admin/claims')}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={submitting}
                                    leftIcon={<Send className="h-4 w-4" />}
                                >
                                    {submitting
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
