import { Fragment } from 'react';
import type { ReactNode } from 'react';
import {
    Breadcrumb,
    BreadcrumbItem as ShadcnBreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { cn } from '@/lib/utils';
import Link from './link';

export interface BreadcrumbItem {
    label: string;
    href?: string;
}

export function Breadcrumbs({
    items,
    className,
}: {
    items: BreadcrumbItem[];
    className?: string;
}) {
    return (
        <Breadcrumb className={className}>
            <BreadcrumbList className="gap-1 text-sm text-ink/60 sm:gap-1">
                {items.map((item, i) => (
                    <Fragment key={i}>
                        {i > 0 && <BreadcrumbSeparator />}
                        <ShadcnBreadcrumbItem>
                            {item.href && i < items.length - 1 ? (
                                <BreadcrumbLink
                                    asChild
                                    className="hover:text-brand"
                                >
                                    <Link href={item.href}>{item.label}</Link>
                                </BreadcrumbLink>
                            ) : (
                                <BreadcrumbPage className="font-medium text-ink">
                                    {item.label}
                                </BreadcrumbPage>
                            )}
                        </ShadcnBreadcrumbItem>
                    </Fragment>
                ))}
            </BreadcrumbList>
        </Breadcrumb>
    );
}

export function PageHeader({
    title,
    description,
    breadcrumbs,
    actions,
    className,
}: {
    title: string;
    description?: string;
    breadcrumbs?: BreadcrumbItem[];
    actions?: ReactNode;
    className?: string;
}) {
    return (
        <div className={cn('mb-6', className)}>
            {breadcrumbs && (
                <Breadcrumbs items={breadcrumbs} className="mb-2" />
            )}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="font-heading text-2xl font-bold text-brand">
                        {title}
                    </h1>
                    {description && (
                        <p className="mt-1 max-w-2xl text-sm text-ink/70">
                            {description}
                        </p>
                    )}
                </div>
                {actions && (
                    <div className="flex flex-shrink-0 items-center gap-2">
                        {actions}
                    </div>
                )}
            </div>
        </div>
    );
}
