import { MailCheck, ArrowLeft, CheckCircle2 } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import Image from '@/components/snn/image';
import { Input } from '@/components/snn/input';
import Link from '@/components/snn/link';
import { useToast } from '@/components/snn/toast';
import { LOGO_SRC } from '@/lib/utils';

export default function VerifyEmailPage() {
    const toast = useToast();
    const [code, setCode] = useState('');
    const [done, setDone] = useState(false);

    const handleVerify = () => {
        if (!code.trim()) {
            toast.error('Please enter the verification code');

            return;
        }

        setDone(true);
        toast.success('Email verified (simulated)');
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
                        <MailCheck className="mx-auto mb-2 h-10 w-10 text-gold" />
                        <h1 className="text-xl font-bold text-brand">
                            Verify Your Email
                        </h1>
                        <p className="mt-1 text-sm text-ink/60">
                            Enter the 6-digit code sent to your email address.
                            (Simulated — use any code for this prototype.)
                        </p>
                    </div>
                    {done ? (
                        <div className="py-4 text-center">
                            <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-success" />
                            <p className="text-sm text-ink/70">
                                Your email has been verified.
                            </p>
                            <Link href="/login" className="mt-4 inline-block">
                                <Button>Continue to Login</Button>
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <Input
                                type="text"
                                maxLength={6}
                                value={code}
                                onChange={(e) =>
                                    setCode(e.target.value.replace(/\D/g, ''))
                                }
                                placeholder="000000"
                                className="h-14 text-center text-2xl font-bold tracking-[0.5em]"
                            />
                            <Button onClick={handleVerify} className="w-full">
                                Verify Email
                            </Button>
                            <Button
                                variant="ghost"
                                onClick={() =>
                                    toast.info('Code resent (simulated)')
                                }
                                className="w-full"
                            >
                                Resend code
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
