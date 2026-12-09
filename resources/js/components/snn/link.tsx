import { Link as InertiaLink } from '@inertiajs/react';
import type { ComponentProps } from 'react';

type Props = Omit<ComponentProps<typeof InertiaLink>, 'href'> & {
    href: string;
};

/** Drop-in for `next/link`: internal URLs go through Inertia, others are plain anchors. */
export default function Link({ href, children, ...props }: Props) {
    if (/^(https?:|mailto:|tel:|#)/.test(href)) {
        const { className, onClick, target, rel, ...rest } =
            props as ComponentProps<'a'>;

        return (
            <a
                href={href}
                className={className}
                onClick={onClick}
                target={target}
                rel={rel}
                {...(rest as object)}
            >
                {children}
            </a>
        );
    }

    return (
        <InertiaLink href={href} {...props}>
            {children}
        </InertiaLink>
    );
}
