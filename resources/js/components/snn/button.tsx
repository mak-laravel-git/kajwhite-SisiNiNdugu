import { Link } from '@inertiajs/react';
import type { ComponentProps, ReactNode } from 'react';
import { Button as ShadcnButton } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type ButtonVariant =
    | 'primary'
    | 'secondary'
    | 'outline'
    | 'ghost'
    | 'danger'
    | 'gold';
type ButtonSize = 'sm' | 'md' | 'lg';

const variantMap: Record<
    ButtonVariant,
    {
        variant: ComponentProps<typeof ShadcnButton>['variant'];
        className?: string;
    }
> = {
    primary: { variant: 'default' },
    secondary: { variant: 'secondary' },
    outline: {
        variant: 'outline',
        className:
            'border-primary text-primary bg-transparent hover:bg-secondary',
    },
    ghost: { variant: 'ghost', className: 'text-primary hover:bg-secondary' },
    danger: { variant: 'destructive', className: 'dark:bg-destructive' },
    gold: {
        variant: 'default',
        className: 'bg-gold text-white hover:bg-gold-dark',
    },
};

const sizeMap: Record<ButtonSize, string> = {
    sm: 'h-9 px-3 text-sm',
    md: 'h-11 px-5 text-sm',
    lg: 'h-12 px-7 text-base',
};

interface SnnButtonProps extends Omit<
    ComponentProps<typeof ShadcnButton>,
    'variant' | 'size'
> {
    variant?: ButtonVariant;
    size?: ButtonSize;
    leftIcon?: ReactNode;
    rightIcon?: ReactNode;
}

export function Button({
    variant = 'primary',
    size = 'md',
    leftIcon,
    rightIcon,
    className,
    children,
    ...props
}: SnnButtonProps) {
    const v = variantMap[variant];

    return (
        <ShadcnButton
            variant={v.variant}
            className={cn(v.className, sizeMap[size], className)}
            {...props}
        >
            {leftIcon}
            {children}
            {rightIcon}
        </ShadcnButton>
    );
}

export function ButtonLink({
    href,
    variant = 'primary',
    size = 'md',
    leftIcon,
    rightIcon,
    className,
    children,
    external = false,
    ...linkProps
}: {
    href: string;
    variant?: ButtonVariant;
    size?: ButtonSize;
    leftIcon?: ReactNode;
    rightIcon?: ReactNode;
    className?: string;
    children: ReactNode;
    external?: boolean;
} & Omit<ComponentProps<'a'>, 'href' | 'children' | 'className'>) {
    const v = variantMap[variant];

    return (
        <ShadcnButton
            asChild
            variant={v.variant}
            className={cn(v.className, sizeMap[size], className)}
        >
            {external ||
            href.startsWith('mailto:') ||
            href.startsWith('tel:') ? (
                <a href={href} {...linkProps}>
                    {leftIcon}
                    {children}
                    {rightIcon}
                </a>
            ) : (
                <Link href={href} {...linkProps}>
                    {leftIcon}
                    {children}
                    {rightIcon}
                </Link>
            )}
        </ShadcnButton>
    );
}
