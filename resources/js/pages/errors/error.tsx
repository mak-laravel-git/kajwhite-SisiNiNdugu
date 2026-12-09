import { Head, Link } from '@inertiajs/react';
import { ShieldAlert, SearchX, ServerCrash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface Props {
    status: 403 | 404 | 500 | 503;
    homeUrl: string;
}

const copy: Record<
    number,
    { title: string; description: string; icon: typeof ShieldAlert }
> = {
    403: {
        title: 'Access denied',
        description:
            'Your account does not have access to this area. You can only open pages that belong to your own portal.',
        icon: ShieldAlert,
    },
    404: {
        title: 'Page not found',
        description:
            'The page you are looking for does not exist or may have been moved.',
        icon: SearchX,
    },
    500: {
        title: 'Something went wrong',
        description:
            'An unexpected error occurred. Please try again in a moment.',
        icon: ServerCrash,
    },
    503: {
        title: 'Temporarily unavailable',
        description:
            'The service is briefly unavailable. Please try again shortly.',
        icon: ServerCrash,
    },
};

export default function ErrorPage({ status, homeUrl }: Props) {
    const { title, description, icon: Icon } = copy[status] ?? copy[500];

    return (
        <>
            <Head title={`${status} – ${title}`} />
            <div className="flex min-h-screen items-center justify-center bg-ivory p-4">
                <Card className="w-full max-w-md text-center">
                    <CardContent className="flex flex-col items-center gap-4 py-4">
                        <div className="flex size-14 items-center justify-center rounded-full bg-sage text-brand">
                            <Icon className="size-7" />
                        </div>
                        <p className="font-heading text-sm font-semibold tracking-widest text-gold-dark">
                            ERROR {status}
                        </p>
                        <h1 className="font-heading text-2xl font-bold text-brand">
                            {title}
                        </h1>
                        <p className="text-sm text-ink/70">{description}</p>
                        <Button asChild>
                            <Link href={homeUrl}>
                                {homeUrl === '/dashboard' || homeUrl === '/'
                                    ? 'Go home'
                                    : 'Go to my dashboard'}
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
