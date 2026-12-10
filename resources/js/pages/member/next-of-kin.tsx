import { useForm, usePage } from '@inertiajs/react';
import { Save } from 'lucide-react';
import React from 'react';
import { update } from '@/actions/App/Http/Controllers/Member/NextOfKinController';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select } from '@/components/snn/input';
import { MemberPage } from '@/components/snn/page';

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
    const { nextOfKin } = usePage<{ nextOfKin: NextOfKinData }>().props;
    const form = useForm<NextOfKinData>({ ...nextOfKin });

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        form.put(update.url(), { preserveScroll: true });
    };

    return (
        <MemberPage
            title="Next of Kin"
            description="The person who will receive bereavement funds on your behalf"
        >
            <Card>
                <CardHeader>
                    <CardTitle>Next of Kin Details</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSave} className="space-y-4">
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
                            <Select
                                label="Relationship"
                                required
                                value={form.data.relationship}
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
                                required
                                value={form.data.contactNumber}
                                onChange={(e) =>
                                    form.setData(
                                        'contactNumber',
                                        e.target.value,
                                    )
                                }
                                error={form.errors.contactNumber}
                            />
                        </div>
                        <div className="flex justify-end">
                            <Button
                                type="submit"
                                disabled={form.processing}
                                leftIcon={<Save className="h-4 w-4" />}
                            >
                                Save Changes
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </MemberPage>
    );
}
