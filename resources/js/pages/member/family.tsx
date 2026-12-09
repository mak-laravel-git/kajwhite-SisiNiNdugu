import { Plus, Trash2, Users } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select } from '@/components/snn/input';
import { MemberPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import type { FamilyMember } from '@/lib/types';
import { generateId } from '@/lib/utils';

const RELATIONSHIPS = [
    { value: 'spouse', label: 'Spouse' },
    { value: 'father', label: 'Father' },
    { value: 'mother', label: 'Mother' },
    { value: 'child', label: 'Child' },
    { value: 'brother', label: 'Brother' },
    { value: 'sister', label: 'Sister' },
];

export default function FamilyPage() {
    const { user } = useAuth();
    const { data, dispatch } = useStore();
    const toast = useToast();
    const member = user?.memberId
        ? data.members.find((m) => m.id === user.memberId)
        : null;
    const [family, setFamily] = useState<FamilyMember[]>(member?.family ?? []);

    if (!member) {
        return null;
    }

    const update = (newFamily: FamilyMember[]) => {
        setFamily(newFamily);
        dispatch({
            type: 'UPDATE_MEMBER',
            member: { ...member, family: newFamily },
        });
    };

    const addFamilyMember = () => {
        update([
            ...family,
            { id: generateId('f'), name: '', relationship: 'child' },
        ]);
    };

    const removeFamilyMember = (id: string) => {
        update(family.filter((f) => f.id !== id));
        toast.success('Family member removed');
    };

    const updateFamilyMember = (
        id: string,
        field: keyof FamilyMember,
        value: string,
    ) => {
        update(family.map((f) => (f.id === id ? { ...f, [field]: value } : f)));
    };

    return (
        <MemberPage
            title="Family Information"
            description="Your covered family members for bereavement support"
            actions={
                <Button
                    size="sm"
                    onClick={addFamilyMember}
                    leftIcon={<Plus className="h-4 w-4" />}
                >
                    Add Family Member
                </Button>
            }
        >
            <Card>
                <CardHeader>
                    <CardTitle>Family Members</CardTitle>
                </CardHeader>
                <CardContent>
                    {family.length === 0 ? (
                        <div className="py-10 text-center">
                            <Users className="mx-auto mb-2 h-10 w-10 text-ink/30" />
                            <p className="text-sm text-ink/60">
                                No family members added yet.
                            </p>
                            <Button
                                onClick={addFamilyMember}
                                className="mt-3"
                                leftIcon={<Plus className="h-4 w-4" />}
                            >
                                Add Family Member
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {family.map((f) => (
                                <div
                                    key={f.id}
                                    className="flex items-end gap-2 rounded-md border border-sage/70 p-3"
                                >
                                    <Input
                                        label="Name"
                                        value={f.name}
                                        onChange={(e) =>
                                            updateFamilyMember(
                                                f.id,
                                                'name',
                                                e.target.value,
                                            )
                                        }
                                        className="flex-1"
                                    />
                                    <Select
                                        label="Relationship"
                                        value={f.relationship}
                                        onChange={(e) =>
                                            updateFamilyMember(
                                                f.id,
                                                'relationship',
                                                e.target.value,
                                            )
                                        }
                                        className="w-40"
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
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => removeFamilyMember(f.id)}
                                        className="text-error hover:bg-error-soft"
                                        aria-label="Remove"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="mt-6 rounded-md bg-sage/40 p-4">
                        <p className="text-xs text-ink/70">
                            <strong>
                                Covered relationships for bereavement support:
                            </strong>{' '}
                            Spouse, Child, Brother, Sister, Mother, Father. Add
                            only family members you have. Changes are saved
                            automatically.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </MemberPage>
    );
}
