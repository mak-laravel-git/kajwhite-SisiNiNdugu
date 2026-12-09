import { Save, ShieldCheck } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useAuth } from '@/lib/auth';

export default function AdminProfilePage() {
    const { user } = useAuth();
    const toast = useToast();
    const [name, setName] = useState(user?.name ?? '');
    const [email, setEmail] = useState(user?.email ?? '');

    const handleSave = () => toast.success('Profile updated (simulated)');

    return (
        <AdminPage title="My Profile" description="Your administrator account">
            <div className="max-w-2xl space-y-4">
                <Card>
                    <CardContent className="flex items-center gap-4">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand text-2xl font-bold text-white">
                            <ShieldCheck className="h-8 w-8" />
                        </div>
                        <div>
                            <p className="text-lg font-semibold text-brand">
                                {user?.name}
                            </p>
                            <p className="text-sm text-ink/60">{user?.email}</p>
                            <p className="mt-1 text-xs text-gold-dark">
                                Administrator
                            </p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Account Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input
                            label="Name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                        <Input
                            label="Email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        <div className="flex justify-end border-t border-sage/70 pt-4">
                            <Button
                                onClick={handleSave}
                                leftIcon={<Save className="h-4 w-4" />}
                            >
                                Save Changes
                            </Button>
                        </div>
                    </CardContent>
                </Card>
                <Card className="bg-sage/40">
                    <CardContent>
                        <p className="text-xs text-ink/70">
                            As an administrator, you have full access to all SNN
                            management features. Both administrators have
                            identical permissions.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
