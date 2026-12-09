import { router, usePage } from '@inertiajs/react';

/** Replacements for the `next/navigation` hooks used by the ported pages. */
export function useRouter() {
    return {
        push: (url: string) => router.visit(url),
        replace: (url: string) => router.visit(url, { replace: true }),
        back: () => window.history.back(),
        refresh: () => router.reload(),
    };
}

export function usePathname(): string {
    return usePage().url.split('?')[0];
}

export function useParams(): Record<string, string> {
    const { id } = usePage<{ id?: string }>().props;

    return { id: id ?? '' };
}

export function useSearchParams(): URLSearchParams {
    const query = usePage().url.split('?')[1] ?? '';

    return new URLSearchParams(query);
}
