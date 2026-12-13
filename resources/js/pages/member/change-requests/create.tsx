import { useForm, usePage } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import InputError from '@/components/input-error';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select, Textarea } from '@/components/snn/input';
import { MemberPage } from '@/components/snn/page';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { DMV_STATES } from '@/lib/dmv-states';

type ProfileCurrent = {
    name: string;
    email: string;
    phone: string;
    country: string;
    state: string;
    city: string;
};

type KinCurrent = {
    name: string;
    relationship: string;
    contactNumber: string;
};

type FamilyRow = {
    id: string;
    name: string;
    relationship: string;
};

type DraftFamily = {
    key: string;
    id?: string;
    name: string;
    relationship: string;
    removed?: boolean;
};

const RELATIONSHIPS = [
    { value: 'spouse', label: 'Spouse' },
    { value: 'father', label: 'Father' },
    { value: 'mother', label: 'Mother' },
    { value: 'child', label: 'Child' },
    { value: 'brother', label: 'Brother' },
    { value: 'sister', label: 'Sister' },
];

const KIN_RELATIONSHIPS = [
    'Spouse',
    'Child',
    'Brother',
    'Sister',
    'Mother',
    'Father',
    'Other',
];

const emptyCurrent = {
    profile: {
        name: '',
        email: '',
        phone: '',
        country: 'USA',
        state: '',
        city: '',
    } satisfies ProfileCurrent,
    nextOfKin: {
        name: '',
        relationship: '',
        contactNumber: '',
    } satisfies KinCurrent,
    family: [] as FamilyRow[],
};

export default function MemberChangeRequestCreatePage() {
    const pageCurrent = usePage<{
        current?: {
            profile: ProfileCurrent;
            nextOfKin: KinCurrent;
            family: FamilyRow[];
        };
    }>().props.current;

    const current = {
        profile: pageCurrent?.profile ?? emptyCurrent.profile,
        nextOfKin: pageCurrent?.nextOfKin ?? emptyCurrent.nextOfKin,
        family: Array.isArray(pageCurrent?.family)
            ? pageCurrent.family
            : emptyCurrent.family,
    };

    const [includeProfile, setIncludeProfile] = useState(false);
    const [includeKin, setIncludeKin] = useState(false);
    const [includeFamily, setIncludeFamily] = useState(false);
    const [familyDraft, setFamilyDraft] = useState<DraftFamily[]>(() =>
        current.family.map((row) => ({
            key: row.id,
            id: row.id,
            name: row.name,
            relationship: row.relationship,
        })),
    );

    const form = useForm({
        message: '',
        proposed: {} as Record<string, unknown>,
        profile: {
            name: current.profile.name,
            email: current.profile.email,
            phone: current.profile.phone,
            country: current.profile.country || 'USA',
            state: current.profile.state,
            city: current.profile.city,
        },
        next_of_kin: { ...current.nextOfKin },
    });

    const buildProposed = () => {
        const proposed: Record<string, unknown> = {};

        if (includeProfile) {
            proposed.profile = { ...form.data.profile };
        }

        if (includeKin) {
            proposed.next_of_kin = { ...form.data.next_of_kin };
        }

        if (includeFamily) {
            const original = new Map(
                current.family.map((row) => [row.id, row]),
            );
            const add: { name: string; relationship: string }[] = [];
            const update: {
                id: string;
                name: string;
                relationship: string;
            }[] = [];
            const remove: string[] = [];

            for (const row of familyDraft) {
                if (row.removed && row.id) {
                    remove.push(row.id);
                    continue;
                }

                if (row.removed) {
                    continue;
                }

                if (!row.id) {
                    add.push({
                        name: row.name,
                        relationship: row.relationship,
                    });
                    continue;
                }

                const before = original.get(row.id);

                if (
                    before &&
                    (before.name !== row.name ||
                        before.relationship !== row.relationship)
                ) {
                    update.push({
                        id: row.id,
                        name: row.name,
                        relationship: row.relationship,
                    });
                }
            }

            proposed.family = { add, update, remove };
        }

        return proposed;
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        const proposed = buildProposed();

        if (
            !includeProfile &&
            !includeKin &&
            !includeFamily
        ) {
            form.setError(
                'proposed',
                'Select at least one section and provide the updated information.',
            );

            return;
        }

        // Inertia v3 transform() sets a callback; it does not return a chainable form.
        form.transform(() => ({
            message: form.data.message,
            proposed,
        }));

        form.post('/member/change-requests', {
            preserveScroll: true,
            onFinish: () => {
                form.transform((data) => data);
            },
        });
    };

    const activeFamily = familyDraft.filter((row) => !row.removed);

    return (
        <MemberPage
            title="Request a change"
            description="Select the information to update, enter the new values, and add a note for administrators."
            actions={
                <ButtonLink href="/member/change-requests" variant="outline" size="sm">
                    Back
                </ButtonLink>
            }
        >
            <form onSubmit={submit} className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>What do you want to change?</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <label className="flex items-center gap-3 text-sm">
                            <Checkbox
                                checked={includeProfile}
                                onCheckedChange={(checked) =>
                                    setIncludeProfile(checked === true)
                                }
                            />
                            <span>Profile (name, email, phone, location)</span>
                        </label>
                        <label className="flex items-center gap-3 text-sm">
                            <Checkbox
                                checked={includeKin}
                                onCheckedChange={(checked) =>
                                    setIncludeKin(checked === true)
                                }
                            />
                            <span>Next of kin</span>
                        </label>
                        <label className="flex items-center gap-3 text-sm">
                            <Checkbox
                                checked={includeFamily}
                                onCheckedChange={(checked) =>
                                    setIncludeFamily(checked === true)
                                }
                            />
                            <span>Family members</span>
                        </label>
                        <InputError message={form.errors.proposed} />
                    </CardContent>
                </Card>

                {includeProfile && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Proposed profile</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Input
                                label="Full Name"
                                value={form.data.profile.name}
                                onChange={(e) =>
                                    form.setData('profile', {
                                        ...form.data.profile,
                                        name: e.target.value,
                                    })
                                }
                                error={form.errors['proposed.profile.name']}
                            />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Input
                                    label="Email"
                                    type="email"
                                    value={form.data.profile.email}
                                    onChange={(e) =>
                                        form.setData('profile', {
                                            ...form.data.profile,
                                            email: e.target.value,
                                        })
                                    }
                                    error={form.errors['proposed.profile.email']}
                                />
                                <Input
                                    label="Phone"
                                    value={form.data.profile.phone}
                                    onChange={(e) =>
                                        form.setData('profile', {
                                            ...form.data.profile,
                                            phone: e.target.value,
                                        })
                                    }
                                    error={form.errors['proposed.profile.phone']}
                                />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-3">
                                <Select
                                    label="Country"
                                    value={form.data.profile.country}
                                    onChange={(e) =>
                                        form.setData('profile', {
                                            ...form.data.profile,
                                            country: e.target.value,
                                        })
                                    }
                                    error={
                                        form.errors['proposed.profile.country']
                                    }
                                >
                                    <option value="USA">USA</option>
                                </Select>
                                <Select
                                    label="State"
                                    value={form.data.profile.state}
                                    onChange={(e) =>
                                        form.setData('profile', {
                                            ...form.data.profile,
                                            state: e.target.value,
                                        })
                                    }
                                    error={form.errors['proposed.profile.state']}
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
                                    value={form.data.profile.city}
                                    onChange={(e) =>
                                        form.setData('profile', {
                                            ...form.data.profile,
                                            city: e.target.value,
                                        })
                                    }
                                    error={form.errors['proposed.profile.city']}
                                />
                            </div>
                        </CardContent>
                    </Card>
                )}

                {includeKin && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Proposed next of kin</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Input
                                label="Full Name"
                                value={form.data.next_of_kin.name}
                                onChange={(e) =>
                                    form.setData('next_of_kin', {
                                        ...form.data.next_of_kin,
                                        name: e.target.value,
                                    })
                                }
                                error={
                                    form.errors['proposed.next_of_kin.name']
                                }
                            />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Select
                                    label="Relationship"
                                    value={form.data.next_of_kin.relationship}
                                    onChange={(e) =>
                                        form.setData('next_of_kin', {
                                            ...form.data.next_of_kin,
                                            relationship: e.target.value,
                                        })
                                    }
                                    error={
                                        form.errors[
                                            'proposed.next_of_kin.relationship'
                                        ]
                                    }
                                >
                                    <option value="">Select...</option>
                                    {KIN_RELATIONSHIPS.map((r) => (
                                        <option key={r} value={r}>
                                            {r}
                                        </option>
                                    ))}
                                </Select>
                                <Input
                                    label="Contact Number"
                                    value={form.data.next_of_kin.contactNumber}
                                    onChange={(e) =>
                                        form.setData('next_of_kin', {
                                            ...form.data.next_of_kin,
                                            contactNumber: e.target.value,
                                        })
                                    }
                                    error={
                                        form.errors[
                                            'proposed.next_of_kin.contactNumber'
                                        ]
                                    }
                                />
                            </div>
                        </CardContent>
                    </Card>
                )}

                {includeFamily && (
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0">
                            <CardTitle>Proposed family</CardTitle>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                leftIcon={<Plus className="h-4 w-4" />}
                                onClick={() =>
                                    setFamilyDraft((rows) => [
                                        ...rows,
                                        {
                                            key: `new-${Date.now()}`,
                                            name: '',
                                            relationship: 'child',
                                        },
                                    ])
                                }
                            >
                                Add
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {activeFamily.length === 0 && (
                                <p className="text-sm text-ink/60">
                                    No family members in this request yet.
                                </p>
                            )}
                            {familyDraft.map((row) =>
                                row.removed ? null : (
                                    <div
                                        key={row.key}
                                        className="flex flex-col gap-2 rounded-md border border-sage/70 p-3 sm:flex-row sm:items-start"
                                    >
                                        <Input
                                            label="Name"
                                            value={row.name}
                                            onChange={(e) =>
                                                setFamilyDraft((rows) =>
                                                    rows.map((item) =>
                                                        item.key === row.key
                                                            ? {
                                                                  ...item,
                                                                  name: e
                                                                      .target
                                                                      .value,
                                                              }
                                                            : item,
                                                    ),
                                                )
                                            }
                                            className="flex-1"
                                        />
                                        <Select
                                            label="Relationship"
                                            value={row.relationship}
                                            onChange={(e) =>
                                                setFamilyDraft((rows) =>
                                                    rows.map((item) =>
                                                        item.key === row.key
                                                            ? {
                                                                  ...item,
                                                                  relationship:
                                                                      e.target
                                                                          .value,
                                                              }
                                                            : item,
                                                    ),
                                                )
                                            }
                                            className="sm:w-44"
                                        >
                                            {RELATIONSHIPS.map((r) => (
                                                <option
                                                    key={r.value}
                                                    value={r.value}
                                                >
                                                    {r.label}
                                                </option>
                                            ))}
                                        </Select>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="text-error sm:mt-6"
                                            onClick={() =>
                                                setFamilyDraft((rows) =>
                                                    rows.map((item) =>
                                                        item.key === row.key
                                                            ? {
                                                                  ...item,
                                                                  removed: true,
                                                              }
                                                            : item,
                                                    ),
                                                )
                                            }
                                            aria-label="Remove"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ),
                            )}
                            <InputError
                                message={form.errors['proposed.family']}
                            />
                        </CardContent>
                    </Card>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Note for administrators</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label htmlFor="message">Why do you need this change?</Label>
                            <Textarea
                                id="message"
                                value={form.data.message}
                                onChange={(e) =>
                                    form.setData('message', e.target.value)
                                }
                                className="mt-2"
                                rows={4}
                            />
                            <InputError message={form.errors.message} />
                        </div>
                        <div className="flex justify-end gap-2">
                            <ButtonLink
                                href="/member/change-requests"
                                variant="outline"
                            >
                                Cancel
                            </ButtonLink>
                            <Button type="submit" disabled={form.processing}>
                                Submit request
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </form>
        </MemberPage>
    );
}
