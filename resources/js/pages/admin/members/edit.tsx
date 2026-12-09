import { Save } from 'lucide-react';
import React, { useState } from 'react';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select, Textarea } from '@/components/snn/input';
import { useParams, useRouter } from '@/components/snn/navigation';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useStore } from '@/lib/store';
import { membershipStatusLabel } from '@/lib/utils';

export default function EditMemberPage() {
    const params = useParams();
    const router = useRouter();
    const { data, dispatch } = useStore();
    const toast = useToast();
    const member = data.members.find((m) => m.id === params.id);
    const [form, setForm] = useState(member);

    if (!member || !form) {
        return (
            <AdminPage title="Member not found">
                <Card>
                    <CardContent className="py-10 text-center">
                        <ButtonLink href="/admin/members" variant="outline">
                            Back to Members
                        </ButtonLink>
                    </CardContent>
                </Card>
            </AdminPage>
        );
    }

    const handleSave = () => {
        dispatch({ type: 'UPDATE_MEMBER', member: form });
        toast.success('Member updated');
        router.push(`/admin/members/${member.id}`);
    };

    return (
        <AdminPage
            title={`Edit — ${member.fullName}`}
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Members', href: '/admin/members' },
                { label: member.fullName, href: `/admin/members/${member.id}` },
                { label: 'Edit' },
            ]}
        >
            <div className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Edit Member</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input
                            label="Full Name"
                            value={form.fullName}
                            onChange={(e) =>
                                setForm({ ...form, fullName: e.target.value })
                            }
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Input
                                label="Email"
                                value={form.email}
                                onChange={(e) =>
                                    setForm({ ...form, email: e.target.value })
                                }
                            />
                            <Input
                                label="Phone"
                                value={form.phone}
                                onChange={(e) =>
                                    setForm({ ...form, phone: e.target.value })
                                }
                            />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Input
                                label="State"
                                value={form.state}
                                onChange={(e) =>
                                    setForm({ ...form, state: e.target.value })
                                }
                            />
                            <Input
                                label="City"
                                value={form.city}
                                onChange={(e) =>
                                    setForm({ ...form, city: e.target.value })
                                }
                            />
                        </div>
                        <Select
                            label="Membership Status"
                            value={form.status}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    status: e.target.value as any,
                                })
                            }
                        >
                            {Object.entries(membershipStatusLabel).map(
                                ([v, l]) => (
                                    <option key={v} value={v}>
                                        {l}
                                    </option>
                                ),
                            )}
                        </Select>
                        <Textarea
                            label="Admin Notes"
                            value={form.adminNotes}
                            onChange={(e) =>
                                setForm({ ...form, adminNotes: e.target.value })
                            }
                            rows={4}
                        />
                        <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                            <Button
                                variant="outline"
                                onClick={() =>
                                    router.push(`/admin/members/${member.id}`)
                                }
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={handleSave}
                                leftIcon={<Save className="h-4 w-4" />}
                            >
                                Save Changes
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
