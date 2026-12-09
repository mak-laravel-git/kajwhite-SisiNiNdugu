import { Lock, Shield, Smartphone, Key } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input } from '@/components/snn/input';
import { MemberPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';

export default function SecurityPage() {
    const toast = useToast();
    const [form, setForm] = useState({ current: '', next: '', confirm: '' });
    const [loading, setLoading] = useState(false);

    const handleChange = (e: React.FormEvent) => {
        e.preventDefault();

        if (!form.current || !form.next || !form.confirm) {
            toast.error('Please complete all fields');

            return;
        }

        if (form.next.length < 8) {
            toast.error('New password must be at least 8 characters');

            return;
        }

        if (form.next !== form.confirm) {
            toast.error('New passwords do not match');

            return;
        }

        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            setForm({ current: '', next: '', confirm: '' });
            toast.success(
                'Password changed (simulated)',
                'Your password has been updated.',
            );
        }, 600);
    };

    return (
        <MemberPage title="Security" description="Manage your account security">
            <div className="max-w-2xl space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Key className="h-4 w-4" /> Change Password
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleChange} className="space-y-4">
                            <Input
                                label="Current Password"
                                type="password"
                                required
                                value={form.current}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        current: e.target.value,
                                    })
                                }
                                leftIcon={<Lock className="h-4 w-4" />}
                            />
                            <Input
                                label="New Password"
                                type="password"
                                required
                                value={form.next}
                                onChange={(e) =>
                                    setForm({ ...form, next: e.target.value })
                                }
                                leftIcon={<Lock className="h-4 w-4" />}
                                hint="Minimum 8 characters"
                            />
                            <Input
                                label="Confirm New Password"
                                type="password"
                                required
                                value={form.confirm}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        confirm: e.target.value,
                                    })
                                }
                                leftIcon={<Lock className="h-4 w-4" />}
                            />
                            <div className="flex justify-end">
                                <Button type="submit" disabled={loading}>
                                    {loading
                                        ? 'Updating...'
                                        : 'Update Password'}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Shield className="h-4 w-4" /> Account Security
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="flex items-center justify-between rounded-md bg-sage/40 p-3">
                            <div>
                                <p className="font-medium text-ink">
                                    Two-Factor Authentication
                                </p>
                                <p className="text-xs text-ink/60">
                                    Add an extra layer of security (simulated)
                                </p>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    toast.info(
                                        '2FA setup is simulated in this prototype',
                                    )
                                }
                            >
                                Enable
                            </Button>
                        </div>
                        <div className="flex items-center justify-between rounded-md bg-sage/40 p-3">
                            <div>
                                <p className="font-medium text-ink">
                                    Active Sessions
                                </p>
                                <p className="text-xs text-ink/60">
                                    Manage devices logged into your account
                                </p>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    toast.info(
                                        'Current session only — prototype',
                                    )
                                }
                            >
                                View
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-sage/40">
                    <CardContent>
                        <div className="flex items-start gap-2">
                            <Smartphone className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
                            <p className="text-xs text-ink/70">
                                This is a static frontend prototype.
                                Authentication and security features are
                                simulated using browser localStorage. Real
                                authentication, encryption, and security will be
                                implemented during backend development.
                            </p>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </MemberPage>
    );
}
