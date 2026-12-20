import { useForm, usePage } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import React from 'react';
import { FamilyPermanenceNote } from '@/components/member/family-permanence-note';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select } from '@/components/snn/input';
import { MemberPage } from '@/components/snn/page';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { DMV_STATES, isDmvState } from '@/lib/dmv-states';
import { PHONE_PLACEHOLDER } from '@/lib/phone';
import type { Member } from '@/lib/types';
import { store } from '@/routes/member/reapply';

const RELATIONSHIPS = [
    'Spouse',
    'Child',
    'Brother',
    'Sister',
    'Mother',
    'Father',
    'Other',
];

const SINGLE_NAMES = [
    { field: 'spouse', label: 'Spouse' },
    { field: 'father', label: 'Father' },
    { field: 'mother', label: 'Mother' },
] as const;

const NAME_LISTS = [
    { field: 'children', label: 'Children', singular: 'Child' },
    { field: 'brothers', label: 'Brothers', singular: 'Brother' },
    { field: 'sisters', label: 'Sisters', singular: 'Sister' },
] as const;

export default function ReapplyPage() {
    const { application, snnPolicy, feeAlreadyPaid } = usePage<{
        application: Member;
        feeAlreadyPaid: boolean;
    }>().props;
    const { annualFee } = snnPolicy;

    const namesOf = (relationship: string) =>
        application.family
            .filter((member) => member.relationship === relationship)
            .map((member) => member.name);

    const form = useForm({
        name: application.fullName,
        phone: application.phone,
        country: 'USA',
        state: isDmvState(application.state) ? application.state : '',
        city: application.city,
        next_of_kin: {
            name: application.nextOfKin.name,
            relationship: application.nextOfKin.relationship as string,
            phone: application.nextOfKin.contactNumber,
        },
        spouse: namesOf('spouse')[0] ?? '',
        father: namesOf('father')[0] ?? '',
        mother: namesOf('mother')[0] ?? '',
        children: namesOf('child'),
        brothers: namesOf('brother'),
        sisters: namesOf('sister'),
        accept_privacy: false,
        accept_terms: false,
    });
    const errors = form.errors as Record<string, string | undefined>;

    const setKin = (key: 'name' | 'relationship' | 'phone', value: string) =>
        form.setData('next_of_kin', {
            ...form.data.next_of_kin,
            [key]: value,
        });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(store.url());
    };

    return (
        <MemberPage
            title="Reapply for Membership"
            description="Check your details, accept the policies and submit a new application"
        >
            <form onSubmit={submit} className="space-y-6">
                {errors.reapply && (
                    <p className="text-sm text-error">{errors.reapply}</p>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Personal Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input
                            label="Full Name"
                            required
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            error={errors.name}
                        />
                        <Input
                            label="Phone"
                            placeholder={PHONE_PLACEHOLDER}
                            required
                            value={form.data.phone}
                            onChange={(e) =>
                                form.setData('phone', e.target.value)
                            }
                            error={errors.phone}
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Select
                                label="State"
                                required
                                value={form.data.state}
                                onChange={(e) =>
                                    form.setData('state', e.target.value)
                                }
                                error={errors.state}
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
                                error={errors.city}
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Next of Kin</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input
                            label="Name"
                            required
                            value={form.data.next_of_kin.name}
                            onChange={(e) => setKin('name', e.target.value)}
                            error={errors['next_of_kin.name']}
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Select
                                label="Relationship"
                                required
                                value={form.data.next_of_kin.relationship}
                                onChange={(e) =>
                                    setKin('relationship', e.target.value)
                                }
                                error={errors['next_of_kin.relationship']}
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
                                label="Contact Number"
                                placeholder={PHONE_PLACEHOLDER}
                                required
                                value={form.data.next_of_kin.phone}
                                onChange={(e) =>
                                    setKin('phone', e.target.value)
                                }
                                error={errors['next_of_kin.phone']}
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Family Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <FamilyPermanenceNote />
                        {SINGLE_NAMES.map(({ field, label }) => (
                            <Input
                                key={field}
                                label={label}
                                value={form.data[field]}
                                onChange={(e) =>
                                    form.setData(field, e.target.value)
                                }
                                error={errors[field]}
                            />
                        ))}
                        {NAME_LISTS.map(({ field, label, singular }) => (
                            <div key={field} className="space-y-2">
                                <p className="text-sm font-medium text-ink">
                                    {label}
                                </p>
                                {form.data[field].map((name, index) => (
                                    <div key={index} className="flex gap-2">
                                        <div className="flex-1">
                                            <Input
                                                readOnly={
                                                    index <
                                                    namesOf(
                                                        singular.toLowerCase(),
                                                    ).length
                                                }
                                                aria-label={`${singular} ${index + 1} name`}
                                                value={name}
                                                onChange={(e) =>
                                                    form.setData(
                                                        field,
                                                        form.data[field].map(
                                                            (item, i) =>
                                                                i === index
                                                                    ? e.target
                                                                          .value
                                                                    : item,
                                                        ),
                                                    )
                                                }
                                                error={
                                                    errors[`${field}.${index}`]
                                                }
                                            />
                                        </div>
                                        {index >=
                                            namesOf(singular.toLowerCase())
                                                .length && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                aria-label={`Remove ${singular}`}
                                                onClick={() =>
                                                    form.setData(
                                                        field,
                                                        form.data[field].filter(
                                                            (_, i) =>
                                                                i !== index,
                                                        ),
                                                    )
                                                }
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </div>
                                ))}
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    leftIcon={<Plus className="h-4 w-4" />}
                                    onClick={() =>
                                        form.setData(field, [
                                            ...form.data[field],
                                            '',
                                        ])
                                    }
                                >
                                    Add {singular}
                                </Button>
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="space-y-3 text-sm">
                        <p className="text-ink/70">
                            {feeAlreadyPaid
                                ? 'This year’s membership fee is already paid, so it is not charged again.'
                                : `A new $${annualFee} annual membership fee applies.`}{' '}
                            A new probationary period starts when you are
                            approved. Your membership number stays the same.
                        </p>
                        {(
                            [
                                ['accept_privacy', 'Privacy Policy'],
                                ['accept_terms', 'Terms & Conditions'],
                            ] as const
                        ).map(([field, label]) => (
                            <div key={field}>
                                <div className="flex items-center gap-2">
                                    <Checkbox
                                        id={field}
                                        checked={form.data[field]}
                                        onCheckedChange={(checked) =>
                                            form.setData(
                                                field,
                                                checked === true,
                                            )
                                        }
                                    />
                                    <Label htmlFor={field}>
                                        I accept the {label}
                                    </Label>
                                </div>
                                {errors[field] && (
                                    <p className="mt-1 text-xs text-error">
                                        {errors[field]}
                                    </p>
                                )}
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <div className="flex justify-end gap-2">
                    <ButtonLink href="/member/membership" variant="outline">
                        Cancel
                    </ButtonLink>
                    <Button type="submit" disabled={form.processing}>
                        Submit reapplication
                    </Button>
                </div>
            </form>
        </MemberPage>
    );
}
