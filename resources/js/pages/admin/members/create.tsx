import React from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';

export default function CreateMemberPage() {
    const toast = useToast();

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
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                toast.success(
                                    'Member created (simulated)',
                                    'Member would be added to the directory.',
                                );
                            }}
                            className="space-y-4"
                        >
                            <Input label="Full Name" required />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Input label="Email" type="email" required />
                                <Input label="Phone" required />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-3">
                                <Select label="Country">
                                    <option>USA</option>
                                </Select>
                                <Input label="State" required />
                                <Input label="City" required />
                            </div>
                            <Input label="Next of Kin Name" required />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Select label="Next of Kin Relationship">
                                    <option>Spouse</option>
                                    <option>Child</option>
                                    <option>Brother</option>
                                    <option>Sister</option>
                                    <option>Mother</option>
                                    <option>Father</option>
                                </Select>
                                <Input label="Next of Kin Contact" required />
                            </div>
                            <div className="rounded-md bg-sage/40 p-3">
                                <p className="text-xs text-ink/70">
                                    Membership number will be assigned
                                    automatically upon approval. The new member
                                    will start with pending status and can be
                                    approved from the Applications page.
                                </p>
                            </div>
                            <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => window.history.back()}
                                >
                                    Cancel
                                </Button>
                                <Button type="submit">Create Member</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
