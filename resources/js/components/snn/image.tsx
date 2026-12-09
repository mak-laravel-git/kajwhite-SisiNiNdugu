import type { ComponentProps } from 'react';

type Props = Omit<ComponentProps<'img'>, 'src'> & {
    src: string;
    alt: string;
    priority?: boolean;
    fill?: boolean;
};

/** Drop-in for `next/image`. */
export default function Image({ priority: fill, style, ...props }: Props) {
    return (
        <img
            loading="lazy"
            style={
                fill
                    ? {
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          ...style,
                      }
                    : style
            }
            {...props}
        />
    );
}
