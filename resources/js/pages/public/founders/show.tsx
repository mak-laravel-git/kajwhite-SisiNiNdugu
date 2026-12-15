import { ArrowLeft, ArrowRight, Info, Quote } from 'lucide-react';
import { PublicLayout } from '@/components/public/public-layout';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import Image from '@/components/snn/image';
import Link from '@/components/snn/link';
import { useParams } from '@/components/snn/navigation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { founders, getFounder } from '@/data/founders';
import { usePortalHome } from '@/hooks/use-portal-home';

export default function FounderDetailPage() {
    const { isGuest } = usePortalHome();
    const { id } = useParams();
    const founder = getFounder(id);

    if (!founder) {
        return (
            <PublicLayout>
                <div className="mx-auto max-w-2xl px-4 py-20 text-center">
                    <h1 className="text-2xl font-bold text-brand">
                        Founder not found
                    </h1>
                    <p className="mt-2 text-sm text-ink/70">
                        We could not find the profile you were looking for.
                    </p>
                    <ButtonLink
                        href="/about"
                        variant="outline"
                        className="mt-6"
                        leftIcon={<ArrowLeft className="h-4 w-4" />}
                    >
                        Back to About Us
                    </ButtonLink>
                </div>
            </PublicLayout>
        );
    }

    const others = founders.filter((f) => f.slug !== founder.slug);

    return (
        <PublicLayout>
            <section className="bg-sage/40 py-12 md:py-16">
                <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                    <Link
                        href="/about"
                        className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline"
                    >
                        <ArrowLeft className="h-4 w-4" /> Back to About Us
                    </Link>
                    <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
                        {founder.photoUrl ? (
                            <Image
                                src={founder.photoUrl}
                                alt={founder.name}
                                width={112}
                                height={112}
                                className="h-28 w-28 flex-shrink-0 rounded-full object-cover"
                            />
                        ) : (
                            <div className="flex h-28 w-28 flex-shrink-0 items-center justify-center rounded-full bg-brand font-heading text-3xl font-bold text-white">
                                {founder.initials}
                            </div>
                        )}
                        <div>
                            <p className="text-sm font-semibold tracking-wider text-gold-dark uppercase">
                                {founder.role}
                            </p>
                            <h1 className="mt-1 text-3xl font-bold text-brand md:text-4xl">
                                {founder.name}
                            </h1>
                            <p className="mt-1 text-sm text-ink/70">
                                {founder.headline}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            <section className="py-12 md:py-16">
                <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6 lg:px-8">
                    {founder.isDemo && (
                        <Alert>
                            <Info />
                            <AlertTitle>Demo content</AlertTitle>
                            <AlertDescription>
                                The official biography and photograph are still
                                pending. This text is a placeholder and will be
                                replaced once it is provided.
                            </AlertDescription>
                        </Alert>
                    )}

                    <Card>
                        <CardContent className="space-y-4 p-6 md:p-8">
                            {founder.bio.map((paragraph) => (
                                <p
                                    key={paragraph}
                                    className="leading-relaxed text-ink/80"
                                >
                                    {paragraph}
                                </p>
                            ))}
                        </CardContent>
                    </Card>

                    {founder.quote && (
                        <blockquote className="flex gap-3 rounded-lg border-l-4 border-gold bg-sage/40 p-6">
                            <Quote className="h-6 w-6 flex-shrink-0 text-gold-dark" />
                            <p className="font-heading text-lg font-medium text-brand">
                                “{founder.quote}”
                            </p>
                        </blockquote>
                    )}

                    <div>
                        <h2 className="mb-3 text-sm font-semibold tracking-wider text-gold-dark uppercase">
                            Focus areas
                        </h2>
                        <div className="flex flex-wrap gap-2">
                            {founder.focusAreas.map((area) => (
                                <Badge
                                    key={area}
                                    variant="secondary"
                                    className="rounded-full px-3 py-1 text-sm"
                                >
                                    {area}
                                </Badge>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 border-t border-sage pt-8 sm:flex-row sm:items-center sm:justify-between">
                        {others.map((other) => (
                            <Link
                                key={other.slug}
                                href={`/about/founders/${other.slug}`}
                                className="inline-flex items-center gap-2 text-sm font-medium text-brand hover:underline"
                            >
                                Meet {other.name}{' '}
                                <ArrowRight className="h-4 w-4" />
                            </Link>
                        ))}
                        {isGuest && (
                            <ButtonLink href="/register">
                                Become a Member
                            </ButtonLink>
                        )}
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
