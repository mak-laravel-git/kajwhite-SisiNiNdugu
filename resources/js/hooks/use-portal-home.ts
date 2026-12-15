import { usePage } from '@inertiajs/react';

/**
 * Whether the visitor is signed out, plus where "my dashboard" lives for
 * their portal. Public pages use it to hide sign-in / join calls to action
 * from people who are already signed in.
 */
export function usePortalHome(): { isGuest: boolean; dashboardHref: string } {
    const { auth, portal } = usePage().props;

    return {
        isGuest: !auth?.user,
        dashboardHref:
            portal === 'admin' ? '/admin/dashboard' : '/member/dashboard',
    };
}
