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
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { DMV_STATES } from '@/lib/dmv-states';
import { PHONE_PLACEHOLDER } from '@/lib/phone';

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
    existing_member: boolean;
    membership_number: string;
    joined_at: string;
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
        existing_member: false,
        membership_number: '',
        joined_at: '',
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
            <div className="w-full">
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
                                    placeholder={PHONE_PLACEHOLDER}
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
                                    placeholder={PHONE_PLACEHOLDER}
                                    required
                                    value={form.data.next_of_kin.phone}
                                    onChange={(e) =>
                                        setKin('phone', e.target.value)
                                    }
                                    error={form.errors['next_of_kin.phone']}
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id="existing_member"
                                    checked={form.data.existing_member}
                                    onCheckedChange={(checked) =>
                                        form.setData(
                                            'existing_member',
                                            checked === true,
                                        )
                                    }
                                />
                                <Label htmlFor="existing_member">
                                    Existing member (joined before this system)
                                </Label>
                            </div>
                            {form.data.existing_member && (
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Input
                                        label="Membership Number"
                                        type="number"
                                        min={1}
                                        required
                                        value={form.data.membership_number}
                                        onChange={(e) =>
                                            form.setData(
                                                'membership_number',
                                                e.target.value,
                                            )
                                        }
                                        error={form.errors.membership_number}
                                    />
                                    <Input
                                        label="Join Date"
                                        type="date"
                                        required
                                        value={form.data.joined_at}
                                        onChange={(e) =>
                                            form.setData(
                                                'joined_at',
                                                e.target.value,
                                            )
                                        }
                                        error={form.errors.joined_at}
                                    />
                                </div>
                            )}
                            <div className="rounded-md bg-sage/40 p-3">
                                <p className="text-xs text-ink/70">
                                    {form.data.existing_member
                                        ? 'This member is added as approved and eligible, with no probation. Their first annual fee is due on January 31.'
                                        : 'Membership number will be assigned automatically upon approval. The new member will start with pending status and can be approved from the Applications page.'}{' '}
                                    A temporary password and activation link
                                    will be emailed to them.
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
