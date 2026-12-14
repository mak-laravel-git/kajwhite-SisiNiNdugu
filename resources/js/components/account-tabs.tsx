import { Link, usePage } from '@inertiajs/react';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit as editProfile } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';

const TABS = [
    { label: 'Profile', href: editProfile() },
    { label: 'Security', href: editSecurity() },
    { label: 'Appearance', href: editAppearance() },
];

/**
 * Admins reach Security and Appearance from "My Profile"; other users have
 * their own sidebar items, so nothing is rendered for them.
 */
export default function AccountTabs() {
    const { portal } = usePage<{ portal?: 'admin' | 'member' | null }>().props;
    const { isCurrentUrl } = useCurrentUrl();

    if (portal !== 'admin') {
        return null;
    }

    return (
        <nav
            aria-label="My Profile"
            className="mb-5 flex gap-1 overflow-x-auto border-b border-sage/70"
        >
            {TABS.map((tab) => (
                <Link
                    key={tab.label}
                    href={tab.href}
                    aria-current={isCurrentUrl(tab.href) ? 'page' : undefined}
                    className={cn(
                        'border-b-2 px-4 py-2.5 text-sm font-medium hover:text-brand',
                        isCurrentUrl(tab.href)
                            ? 'border-brand text-brand'
                            : 'border-transparent text-ink/60',
                    )}
                >
                    {tab.label}
                </Link>
            ))}
        </nav>
    );
}
