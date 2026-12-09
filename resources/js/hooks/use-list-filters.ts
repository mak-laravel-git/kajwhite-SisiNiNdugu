import { router } from '@inertiajs/react';
import { useRef, useState } from 'react';

/**
 * Server-side list filtering: keeps the filter values in local state and
 * re-visits the same URL with the new query string (debounced for text
 * search), so search, filters and pagination are applied by Laravel.
 */
export function useListFilters<T extends Record<string, string>>(
    url: string,
    initial: T,
) {
    const [values, setValues] = useState<T>(initial);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const visit = (next: T, page?: number) => {
        router.get(
            url,
            { ...next, ...(page && page > 1 ? { page } : {}) },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const update = (key: keyof T, value: string, debounce = false) => {
        const next = { ...values, [key]: value };
        setValues(next);

        if (timer.current) {
            clearTimeout(timer.current);
        }

        if (debounce) {
            timer.current = setTimeout(() => visit(next), 300);
        } else {
            visit(next);
        }
    };

    return {
        values,
        update,
        goToPage: (page: number) => visit(values, page),
    };
}
