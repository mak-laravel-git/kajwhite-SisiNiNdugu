import { useForm } from '@inertiajs/react';
import React from 'react';
import { store } from '@/actions/App/Http/Controllers/Admin/MemberController';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { DMV_STATES } from '@/lib/dmv-states';

const RELATIONSHIPS = [
    'Spouse',
    'Child',
    'Brother',
    'Sister',
    'Mother',
    'Father',
    'Other',
] as const;

type CreateMemberForm = {
    name: string;
    email: string;
    phone: string;
    country: string;
    state: string;
    city: string;
    next_of_kin: {
        name: string;
        relationship: string;
        phone: string;
    };
};

export default function CreateMemberPage() {
    const form = useForm<CreateMemberForm>({
        name: '',
        email: '',
        phone: '',
        country: 'USA',
        state: '',
        city: '',
        next_of_kin: {
            name: '',
            relationship: '',
            phone: '',
        },
    });

    const setKin = (
        key: keyof CreateMemberForm['next_of_kin'],
        value: string,
    ) =>
        form.setData('next_of_kin', {
            ...form.data.next_of_kin,
            [key]: value,
        });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(store.url());
    };

    return (
        <AdminPage
            title="Add Member"
            description="Manually create a new member record"
        >
            <div className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Member Information</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <Input
                                label="Full Name"
                                required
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
                                    required
                                    value={form.data.email}
                                    onChange={(e) =>
                                        form.setData('email', e.target.value)
                                    }
                                    error={form.errors.email}
                                />
                                <Input
                                    label="Phone"
                                    required
                                    value={form.data.phone}
                                    onChange={(e) =>
                                        form.setData('phone', e.target.value)
                                    }
                                    error={form.errors.phone}
                                />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-3">
                                <Select
                                    label="Country"
                                    required
                                    value={form.data.country}
                                    onChange={(e) =>
                                        form.setData('country', e.target.value)
                                    }
                                    error={form.errors.country}
                                >
                                    <option value="USA">USA</option>
                                </Select>
                                <Select
                                    label="State"
                                    required
                                    value={form.data.state}
                                    onChange={(e) =>
                                        form.setData('state', e.target.value)
                                    }
                                    error={form.errors.state}
                                >
                                    <option value="">Select state</option>
                                    {DMV_STATES.map((state) => (
                                        <option key={state} value={state}>
                                            {state}
                                        </option>
                                    ))}
                                </Select>
                                <Input
                                    label="City"
                                    required
                                    value={form.data.city}
                                    onChange={(e) =>
                                        form.setData('city', e.target.value)
                                    }
                                    error={form.errors.city}
                                />
                            </div>
                            <Input
                                label="Next of Kin Name"
                                required
                                value={form.data.next_of_kin.name}
                                onChange={(e) => setKin('name', e.target.value)}
                                error={form.errors['next_of_kin.name']}
                            />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Select
                                    label="Next of Kin Relationship"
                                    required
                                    value={form.data.next_of_kin.relationship}
                                    onChange={(e) =>
                                        setKin('relationship', e.target.value)
                                    }
                                    error={
                                        form.errors['next_of_kin.relationship']
                                    }
                                >
                                    <option value="">Select...</option>
                                    {RELATIONSHIPS.map((relationship) => (
                                        <option
                                            key={relationship}
                                            value={relationship}
                                        >
                                            {relationship}
                                        </option>
                                    ))}
                                </Select>
                                <Input
                                    label="Next of Kin Contact"
                                    required
                                    value={form.data.next_of_kin.phone}
                                    onChange={(e) =>
                                        setKin('phone', e.target.value)
                                    }
                                    error={form.errors['next_of_kin.phone']}
                                />
                            </div>
                            <div className="rounded-md bg-sage/40 p-3">
                                <p className="text-xs text-ink/70">
                                    Membership number will be assigned
                                    automatically upon approval. The new member
                                    will start with pending status and can be
                                    approved from the Applications page. A
                                    temporary password and activation link will
                                    be emailed to them.
                                </p>
                            </div>
                            <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => window.history.back()}
                                    disabled={form.processing}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                >
                                    Create Member
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
