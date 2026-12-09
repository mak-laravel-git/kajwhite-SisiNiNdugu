import { usePage } from '@inertiajs/react';

export default function AppLogo() {
    const { portal } = usePage<{ portal?: 'admin' | 'member' | null }>().props;

    return (
        <>
            <div className="flex aspect-square size-8 items-center justify-center rounded-full bg-white p-1">
                <img src="/logo.svg" alt="SNN" width={28} height={28} />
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
