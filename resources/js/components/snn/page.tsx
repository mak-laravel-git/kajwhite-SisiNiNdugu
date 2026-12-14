import type { ReactNode } from 'react';
import { PageHeader } from './page-header';
import type { BreadcrumbItem } from './page-header';

interface PortalPageProps {
    title: string;
    description?: string;
    breadcrumbs?: BreadcrumbItem[];
    actions?: ReactNode;
    hideHeaderOnPrint?: boolean;
    children: ReactNode;
}

function makePage(portal?: 'member' | 'admin') {
    return function PortalPage({
        title,
        description,
        breadcrumbs,
        actions,
        hideHeaderOnPrint = false,
        children,
    }: PortalPageProps) {
        return (
            <div className="mx-auto w-full max-w-7xl p-4 md:p-6">
                <PageHeader
                    title={title}
                    description={description}
                    breadcrumbs={
                        breadcrumbs ?? [
                            {
                                label: 'Dashboard',
                                href: portal
                                    ? `/${portal}/dashboard`
                                    : '/dashboard',
                            },
                            { label: title },
                        ]
                    }
                    actions={actions}
                    className={hideHeaderOnPrint ? 'no-print' : undefined}
                />
                {children}
            </div>
        );
    };
}

export const MemberPage = makePage('member');
export const AdminPage = makePage('admin');
/** Pages shared by both portals; `/dashboard` forwards to the right one. */
export const AccountPage = makePage();
