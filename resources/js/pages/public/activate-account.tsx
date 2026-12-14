import { UserCheck, ArrowLeft, CheckCircle2 } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import Image from '@/components/snn/image';
import { Input } from '@/components/snn/input';
import Link from '@/components/snn/link';
import { useToast } from '@/components/snn/toast';
import { LOGO_SRC } from '@/lib/utils';

export default function ActivateAccountPage() {
    const toast = useToast();
    const [token, setToken] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [done, setDone] = useState(false);

    const handleActivate = () => {
        if (!token.trim()) {
            return toast.error('Please enter your activation token');
        }

        if (password.length < 8) {
            return toast.error('Password must be at least 8 characters');
        }

        if (password !== confirm) {
            return toast.error('Passwords do not match');
        }

        setDone(true);
        toast.success('Account activated (simulated)');
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-ivory p-4">
            <Card className="w-full max-w-md">
                <CardContent className="p-8">
                    <div className="mb-6 text-center">
                        <Image
                            src={LOGO_SRC}
                            alt="SNN"
                            width={84}
                            height={56}
                            className="mx-auto mb-3 h-16 w-auto dark:rounded-lg dark:bg-white dark:p-1"
                        />
                        <UserCheck className="mx-auto mb-2 h-10 w-10 text-gold" />
                        <h1 className="text-xl font-bold text-brand">
                            Activate Your Account
                        </h1>
                        <p className="mt-1 text-sm text-ink/60">
                            Existing members: enter the activation token sent to
                            you and set a password to access your account.
                        </p>
                    </div>
                    {done ? (
                        <div className="py-4 text-center">
                            <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-success" />
                            <p className="text-sm text-ink/70">
                                Your account has been activated. You can now
                                sign in.
                            </p>
                            <Link href="/login" className="mt-4 inline-block">
                                <Button>Continue to Login</Button>
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <Input
                                label="Activation Token"
                                required
                                value={token}
                                onChange={(e) => setToken(e.target.value)}
                                placeholder="Enter your activation token"
                            />
                            <Input
                                label="New Password"
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                hint="Minimum 8 characters"
                            />
                            <Input
                                label="Confirm Password"
                                type="password"
                                required
                                value={confirm}
                                onChange={(e) => setConfirm(e.target.value)}
                            />
                            <Button onClick={handleActivate} className="w-full">
                                Activate Account
                            </Button>
                        </div>
                    )}
                    <div className="mt-6 text-center">
                        <Link
                            href="/login"
                            className="inline-flex items-center gap-1 text-sm text-brand hover:underline"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" /> Back to login
                        </Link>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
