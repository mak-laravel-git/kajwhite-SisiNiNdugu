import { usePage } from '@inertiajs/react';
import { LOGO_SRC } from '@/lib/utils';

export default function AppLogo() {
    const { portal } = usePage<{ portal?: 'admin' | 'member' | null }>().props;

    return (
        <>
            <div className="flex h-9 items-center justify-center rounded-md bg-white px-1.5 py-0.5">
                <img
                    src={LOGO_SRC}
                    alt="Sisi Ni Ndugu"
                    width={48}
                    height={32}
                    className="h-8 w-auto"
                />
            </div>
            <div className="ml-1 grid flex-1 text-left text-sm">
                <span className="truncate font-heading leading-tight font-bold">
                    Sisi Ni Ndugu
                </span>
                {portal && (
                    <span className="truncate text-[9px] tracking-wider text-gold uppercase">
                        {portal} portal
                    </span>
                )}
            </div>
        </>
    );
}
