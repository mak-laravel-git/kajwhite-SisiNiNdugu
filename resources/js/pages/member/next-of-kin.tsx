import { Save } from 'lucide-react';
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

export default function NextOfKinPage() {
    const { user } = useAuth();
    const { data, dispatch } = useStore();
    const toast = useToast();
    const member = user?.memberId
        ? data.members.find((m) => m.id === user.memberId)
        : null;
    const [form, setForm] = useState(
        member?.nextOfKin ?? { name: '', relationship: '', contactNumber: '' },
    );

    if (!member) {
        return null;
    }

    const handleSave = () => {
        dispatch({
            type: 'UPDATE_MEMBER',
            member: { ...member, nextOfKin: form },
        });
        toast.success('Next of kin updated');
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
                <CardContent className="space-y-4">
                    <Input
                        label="Full Name"
                        required
                        value={form.name}
                        onChange={(e) =>
                            setForm({ ...form, name: e.target.value })
                        }
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Select
                            label="Relationship"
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
                            <option value="Spouse">Spouse</option>
                            <option value="Child">Child</option>
                            <option value="Brother">Brother</option>
                            <option value="Sister">Sister</option>
                            <option value="Mother">Mother</option>
                            <option value="Father">Father</option>
                            <option value="Other">Other</option>
                        </Select>
                        <Input
                            label="Contact Number"
                            required
                            value={form.contactNumber}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    contactNumber: e.target.value,
                                })
                            }
                        />
                    </div>
                    <div className="flex justify-end">
                        <Button
                            onClick={handleSave}
                            leftIcon={<Save className="h-4 w-4" />}
                        >
                            Save Changes
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </MemberPage>
    );
}
