import type { ComponentProps } from 'react';
import {
    Card as ShadcnCard,
    CardContent as ShadcnCardContent,
    CardDescription as ShadcnCardDescription,
    CardFooter as ShadcnCardFooter,
    CardHeader as ShadcnCardHeader,
    CardTitle as ShadcnCardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function Card({
    className,
    ...props
}: ComponentProps<typeof ShadcnCard>) {
    return (
        <ShadcnCard
            className={cn(
                'gap-0 rounded-lg border-sage/70 py-0 shadow-sm',
                className,
            )}
            {...props}
        />
    );
}

export function CardHeader({
    className,
    ...props
}: ComponentProps<typeof ShadcnCardHeader>) {
    return (
        <ShadcnCardHeader
            className={cn('gap-0 border-b border-sage/70 p-5', className)}
            {...props}
        />
    );
}

export function CardTitle({
    className,
    ...props
}: ComponentProps<typeof ShadcnCardTitle>) {
    return (
        <ShadcnCardTitle
            className={cn(
                'font-heading text-lg leading-normal font-semibold text-brand',
                className,
            )}
            {...props}
        />
    );
}

export function CardDescription({
    className,
    ...props
}: ComponentProps<typeof ShadcnCardDescription>) {
    return (
        <ShadcnCardDescription
            className={cn('mt-1 text-sm text-ink/70', className)}
            {...props}
        />
    );
}

export function CardContent({
    className,
    ...props
}: ComponentProps<typeof ShadcnCardContent>) {
    return <ShadcnCardContent className={cn('p-5', className)} {...props} />;
}

export function CardFooter({
    className,
    ...props
}: ComponentProps<typeof ShadcnCardFooter>) {
    return (
        <ShadcnCardFooter
            className={cn('gap-2 border-t border-sage/70 p-5', className)}
            {...props}
        />
    );
}
