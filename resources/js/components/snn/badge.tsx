import type { ComponentProps, ReactNode } from 'react';
import { Badge as ShadcnBadge } from '@/components/ui/badge';
import { cn, statusBadgeClass } from '@/lib/utils';

const variants: Record<string, string> = {
    default: 'bg-sage text-brand',
    success: 'bg-success-soft text-success',
    warning: 'bg-warning-soft text-warning',
    error: 'bg-error-soft text-error',
    info: 'bg-info-soft text-info',
    pending: 'bg-pending-soft text-pending',
    brand: 'bg-brand text-white',
    gold: 'bg-gold/10 text-gold-dark',
};

interface BadgeProps extends Omit<
    ComponentProps<typeof ShadcnBadge>,
    'variant'
> {
    variant?: keyof typeof variants;
    icon?: ReactNode;
}

export function Badge({
    variant = 'default',
    icon,
    className,
    children,
    ...props
}: BadgeProps) {
    return (
        <ShadcnBadge
            className={cn(
                'gap-1.5 rounded-full border-transparent px-2.5 py-0.5 text-xs font-medium',
                variants[variant],
                className,
            )}
            {...props}
        >
            {icon}
            {children}
        </ShadcnBadge>
    );
}

export function StatusBadge({
    status,
    labelMap,
    className,
}: {
    status: string;
    labelMap: Record<string, string>;
    className?: string;
}) {
    return (
        <ShadcnBadge
            className={cn(
                'gap-1.5 rounded-full border-transparent px-2.5 py-0.5 text-xs font-medium',
                statusBadgeClass(status),
                className,
            )}
        >
            <span
                className="h-1.5 w-1.5 rounded-full bg-current opacity-70"
                aria-hidden="true"
            />
            {labelMap[status] ?? status}
        </ShadcnBadge>
    );
}
