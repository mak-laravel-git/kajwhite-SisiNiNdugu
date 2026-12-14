import { CheckCircle2, ArrowRight, Clock } from 'lucide-react';
import React, { useEffect } from 'react';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import Image from '@/components/snn/image';
import Link from '@/components/snn/link';
import { useRouter } from '@/components/snn/navigation';
import { useAuth } from '@/lib/auth';
import { LOGO_SRC } from '@/lib/utils';

export default function RegistrationSuccessPage() {
    const router = useRouter();
    const { user } = useAuth();

    useEffect(() => {
        // Auto-redirect to dashboard after 5 seconds
        const t = setTimeout(() => {
            if (user) {
                router.push(
                    user.role === 'admin'
                        ? '/admin/dashboard'
                        : '/member/dashboard',
                );
            }
        }, 5000);

        return () => clearTimeout(t);
    }, [user, router]);

    return (
        <div className="flex min-h-screen items-center justify-center bg-ivory p-4">
            <Card className="w-full max-w-lg">
                <CardContent className="p-8 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success-soft">
                        <CheckCircle2 className="h-9 w-9 text-success" />
                    </div>
                    <Image
                        src={LOGO_SRC}
                        alt="SNN"
                        width={90}
                        height={60}
                        className="mx-auto mb-3 h-16 w-auto dark:rounded-lg dark:bg-white dark:p-1"
                    />
                    <h1 className="text-2xl font-bold text-brand">
                        Application Submitted!
                    </h1>
                    <p className="mt-2 text-sm text-ink/70">
                        Thank you for applying to join Sisi Ni Ndugu. Your
                        application has been received and is now under review by
                        our administrators.
                    </p>

                    <div className="mt-6 rounded-md bg-sage/40 p-4 text-left">
                        <div className="flex items-start gap-2">
                            <Clock className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
                            <div>
                                <p className="text-sm font-medium text-brand">
                                    What happens next?
                                </p>
                                <ul className="mt-2 space-y-1.5 text-xs text-ink/70">
                                    <li>
                                        • You'll get immediate access to your
                                        pending applicant dashboard
                                    </li>
                                    <li>
                                        • Administrators will review your
                                        application
                                    </li>
                                    <li>
                                        • Upon approval, you'll receive a
                                        membership number
                                    </li>
                                    <li>
                                        • Your 90-day probationary period begins
                                        after approval
                                    </li>
                                    <li>
                                        • You'll need to pay the $20 joining fee
                                        (configurable timing)
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <div className="mt-6">
                        <ButtonLink
                            href="/member/dashboard"
                            className="w-full"
                            rightIcon={<ArrowRight className="h-4 w-4" />}
                        >
                            Go to My Dashboard
                        </ButtonLink>
                    </div>
                    <p className="mt-3 text-xs text-ink/50">
                        You will be redirected automatically in a few seconds...
                    </p>
                    <p className="mt-4 text-xs text-ink/50">
                        <Link href="/" className="hover:underline">
                            Return to home page
                        </Link>
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
