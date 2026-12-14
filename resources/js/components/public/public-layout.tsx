import type { ReactNode } from 'react';
import { PublicFooter } from './public-footer';
import { PublicHeader } from './public-header';

export function PublicLayout({
    children,
    flushFooter = false,
}: {
    children: ReactNode;
    /** No gap above the footer, for pages that end with a full-width section. */
    flushFooter?: boolean;
}) {
    return (
        <div className="flex min-h-screen flex-col bg-ivory text-ink">
            <PublicHeader />
            <main className="flex-1">{children}</main>
            <PublicFooter flush={flushFooter} />
        </div>
    );
}
