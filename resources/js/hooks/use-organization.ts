import { usePage } from '@inertiajs/react';
import { LOGO_SRC } from '@/lib/utils';
import type { Organization } from '@/types';

const fallback: Organization = {
    name: 'Sisi Ni Ndugu',
    email: 'ssnindugu@gmail.com',
    phones: ['+1 301-281-7158', '+1 240-795-9070'],
    logoUrl: LOGO_SRC,
};

/** Public organization details, as saved in Admin > Settings > General. */
export function useOrganization(): Organization {
    const { organization } = usePage().props;

    return organization ?? fallback;
}

export function whatsAppUrl(phone: string): string {
    return `https://wa.me/${phone.replace(/\D/g, '')}`;
}
