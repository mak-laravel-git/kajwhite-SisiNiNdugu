import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { useOrganization } from '@/hooks/use-organization';
import { home, register } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const organization = useOrganization();

    return (
        <div className="min-h-screen bg-ivory">
            <header className="border-b border-sage/70 bg-card">
                <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <Link href={home()} className="flex items-center">
                        <img
                            src={organization.logoUrl}
                            alt={organization.name}
                            width={84}
                            height={56}
                            className="box-content h-14 w-auto rounded-lg p-0.5 dark:bg-white"
                        />
                    </Link>
                    <Button asChild variant="outline" size="sm">
                        <Link href={register()}>Become a Member</Link>
                    </Button>
                </div>
            </header>

            <main className="mx-auto w-full max-w-md px-4 py-10 sm:py-14">
                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold text-brand">{title}</h1>
                    {description && (
                        <p className="mt-2 text-ink/60">{description}</p>
                    )}
                </div>

                <Card>
                    <CardContent className="p-6 md:p-8">{children}</CardContent>
                </Card>

                <p className="mt-6 text-center text-sm">
                    <Link
                        href={home()}
                        className="inline-flex items-center gap-1 text-brand hover:underline"
                    >
                        <ArrowLeft className="h-4 w-4" /> Back to home
                    </Link>
                </p>
            </main>
        </div>
    );
}
