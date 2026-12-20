import { useForm, usePage } from '@inertiajs/react';
import { Save } from 'lucide-react';
import React from 'react';
import { update } from '@/actions/App/Http/Controllers/Admin/MemberController';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select, Textarea } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { DMV_STATES } from '@/lib/dmv-states';
import { PHONE_PLACEHOLDER } from '@/lib/phone';
import type { Member } from '@/lib/types';

export default function EditMemberPage() {
    const { member } = usePage<{ member: Member }>().props;
    const form = useForm({
        name: member.fullName,
        email: member.email,
        phone: member.phone ?? '',
        state: member.state ?? '',
        city: member.city ?? '',
        admin_notes: member.adminNotes ?? '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.put(update.url(Number(member.id)));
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
            <form onSubmit={submit} className="w-full">
                <Card>
                    <CardHeader>
                        <CardTitle>Edit Member</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input
                            label="Full Name"
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            error={form.errors.name}
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Input
                                label="Email"
                                type="email"
                                value={form.data.email}
                                onChange={(e) =>
                                    form.setData('email', e.target.value)
                                }
                                error={form.errors.email}
                            />
                            <Input
                                label="Phone"
                                placeholder={PHONE_PLACEHOLDER}
                                value={form.data.phone}
                                onChange={(e) =>
                                    form.setData('phone', e.target.value)
                                }
                                error={form.errors.phone}
                            />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Select
                                label="State"
                                value={form.data.state}
                                onChange={(e) =>
                                    form.setData('state', e.target.value)
                                }
                                error={form.errors.state}
                            >
                                <option value="">Not set</option>
                                {DMV_STATES.map((state) => (
                                    <option key={state} value={state}>
                                        {state}
                                    </option>
                                ))}
                            </Select>
                            <Input
                                label="City"
                                value={form.data.city}
                                onChange={(e) =>
                                    form.setData('city', e.target.value)
                                }
                                error={form.errors.city}
                            />
                        </div>
                        <Textarea
                            label="Admin Notes"
                            value={form.data.admin_notes}
                            onChange={(e) =>
                                form.setData('admin_notes', e.target.value)
                            }
                            error={form.errors.admin_notes}
                            rows={4}
                        />
                        <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                            <ButtonLink
                                href={`/admin/members/${member.id}`}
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
        </AdminPage>
    );
}
