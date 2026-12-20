import { useForm, usePage } from '@inertiajs/react';
import { Save } from 'lucide-react';
import React from 'react';
import { update } from '@/actions/App/Http/Controllers/Member/NextOfKinController';
import { MembershipInfoLockedAlert } from '@/components/member/membership-info-locked-alert';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select } from '@/components/snn/input';
import { MemberPage } from '@/components/snn/page';
import { PHONE_PLACEHOLDER } from '@/lib/phone';

interface NextOfKinData {
    name: string;
    relationship: string;
    contactNumber: string;
}

const RELATIONSHIPS = [
    'Spouse',
    'Child',
    'Brother',
    'Sister',
    'Mother',
    'Father',
    'Other',
];

export default function NextOfKinPage() {
    const {
        nextOfKin,
        canEditMembershipInfo = false,
        hasPendingChangeRequest = false,
    } = usePage<{
        nextOfKin: NextOfKinData;
    }>().props;
    const canEdit = canEditMembershipInfo;
    const form = useForm<NextOfKinData>({ ...nextOfKin });

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();

        if (!canEdit) {
            return;
        }

        form.put(update.url(), { preserveScroll: true });
    };

    return (
        <MemberPage
            title="Next of Kin"
            description="The person who will receive bereavement funds on your behalf"
        >
            {!canEdit && (
                <MembershipInfoLockedAlert
                    hasPendingChangeRequest={hasPendingChangeRequest}
                />
            )}

            <Card>
                <CardHeader>
                    <CardTitle>Next of Kin Details</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSave} className="space-y-4">
                        <Input
                            label="Full Name"
                            required={canEdit}
                            value={form.data.name}
                            readOnly={!canEdit}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            error={form.errors.name}
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Select
                                label="Relationship"
                                required={canEdit}
                                value={form.data.relationship}
                                disabled={!canEdit}
                                onChange={(e) =>
                                    form.setData('relationship', e.target.value)
                                }
                                error={form.errors.relationship}
                            >
                                <option value="">Select...</option>
                                {RELATIONSHIPS.map((r) => (
                                    <option key={r} value={r}>
                                        {r}
                                    </option>
                                ))}
                            </Select>
                            <Input
                                label="Contact Number"
                                placeholder={PHONE_PLACEHOLDER}
                                required={canEdit}
                                value={form.data.contactNumber}
                                readOnly={!canEdit}
                                onChange={(e) =>
                                    form.setData(
                                        'contactNumber',
                                        e.target.value,
                                    )
                                }
                                error={form.errors.contactNumber}
                            />
                        </div>
                        {canEdit && (
                            <div className="flex justify-end">
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                    leftIcon={<Save className="h-4 w-4" />}
                                >
                                    Save Changes
                                </Button>
                            </div>
                        )}
                    </form>
                </CardContent>
            </Card>
        </MemberPage>
    );
}
