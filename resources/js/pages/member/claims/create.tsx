import { Send, Info } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { FileUpload } from '@/components/snn/file-upload';
import { Input, Select, Textarea } from '@/components/snn/input';
import { useRouter } from '@/components/snn/navigation';
import { MemberPage } from '@/components/snn/page';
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
    const member = user?.memberId
        ? data.members.find((m) => m.id === user.memberId)
        : null;
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState({
        deceasedName: '',
        relationship: '',
        dateOfDeath: '',
        description: '',
        nextOfKinName: member?.nextOfKin.name ?? '',
        nextOfKinContact: member?.nextOfKin.contactNumber ?? '',
    });

    if (!member) {
        return null;
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (
            !form.deceasedName ||
            !form.relationship ||
            !form.dateOfDeath ||
            !form.description
        ) {
            toast.error('Please complete all required fields');

            return;
        }

        setSubmitting(true);
        setTimeout(() => {
            const claimId = generateId('cl');
            const claimNum = data.claims.length + 1;
            const now = new Date().toISOString();
            const newClaim: Claim = {
                id: claimId,
                claimReference: `SNN-CL-${String(claimNum).padStart(3, '0')}`,
                memberId: member.id,
                deceasedName: form.deceasedName,
                relationship: form.relationship as any,
                dateOfDeath: form.dateOfDeath,
                description: form.description,
                nextOfKinName: form.nextOfKinName,
                nextOfKinContact: form.nextOfKinContact,
                supportingDocuments: [],
                status: 'submitted',
                adminNotes: '',
                submittedAt: now,
                relatedCampaignId: null,
                timeline: [
                    {
                        date: now,
                        event: 'Claim submitted by member',
                        actor: member.fullName,
                    },
                ],
            };
            dispatch({ type: 'ADD_CLAIM', claim: newClaim });
            dispatch({
                type: 'ADD_NOTIFICATION',
                notification: {
                    id: generateId('n'),
                    userId: user!.id,
                    type: 'claim_status_update',
                    title: 'Claim Submitted',
                    message: `Your bereavement claim ${newClaim.claimReference} has been submitted for review.`,
                    read: false,
                    createdAt: now,
                    link: `/member/claims/${claimId}`,
                },
            });
            data.users
                .filter((u) => u.role === 'admin')
                .forEach((admin) => {
                    dispatch({
                        type: 'ADD_NOTIFICATION',
                        notification: {
                            id: generateId('n'),
                            userId: admin.id,
                            type: 'claim_status_update',
                            title: 'New Claim Submitted',
                            message: `${member.fullName} submitted a bereavement claim for review.`,
                            read: false,
                            createdAt: now,
                            link: `/admin/claims/${claimId}`,
                        },
                    });
                });
            setSubmitting(false);
            toast.success('Claim submitted', 'Your claim is now under review.');
            router.push(`/member/claims/${claimId}`);
        }, 800);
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
            <div className="max-w-3xl">
                <Card className="mb-4 bg-sage/40">
                    <CardContent>
                        <div className="flex items-start gap-2">
                            <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
                            <div className="text-xs text-ink/70">
                                <p className="mb-1 font-semibold text-brand">
                                    Covered Family Relationships
                                </p>
                                <p>
                                    SNN provides bereavement support for the
                                    loss of: eligible member, spouse, child,
                                    brother, sister, mother, or father.
                                </p>
                                <p className="mt-2">
                                    The exact claim submission process and
                                    required documentation are being finalized.
                                    This is a proposed prototype workflow.
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Claim Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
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
                                    label="Relationship to You"
                                    required
                                    value={form.relationship}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            relationship: e.target.value,
                                        })
                                    }
                                >
                                    <option value="">Select...</option>
                                    <option value="self">Self</option>
                                    <option value="spouse">Spouse</option>
                                    <option value="child">Child</option>
                                    <option value="brother">Brother</option>
                                    <option value="sister">Sister</option>
                                    <option value="mother">Mother</option>
                                    <option value="father">Father</option>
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
                                placeholder="Brief, respectful description of the loss..."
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
                            <FileUpload
                                label="Supporting Documents (simulated)"
                                accept="image/*,.pdf"
                                hint="Death certificate or supporting documentation (simulated upload — no real documents required)"
                            />
                            <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        router.push('/member/claims')
                                    }
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={submitting}
                                    leftIcon={<Send className="h-4 w-4" />}
                                >
                                    {submitting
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
