import { usePage } from '@inertiajs/react';

import { useOrganization } from '@/hooks/use-organization';
export default function AppLogo() {
    const organization = useOrganization();
    const { portal } = usePage<{ portal?: 'admin' | 'member' | null }>().props;

    return (
        <>
            <div className="flex h-9 items-center justify-center rounded-md bg-white px-1.5 py-0.5">
                <img
                    src={organization.logoUrl}
                    alt={organization.name}
                    width={48}
                    height={32}
                    className="h-8 w-auto"
                />
            </div>
            <div className="ml-1 grid flex-1 text-left text-sm">
                <span className="truncate font-heading leading-tight font-bold">
                    {organization.name}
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
