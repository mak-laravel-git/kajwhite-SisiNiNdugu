import { usePage } from '@inertiajs/react';
import { Menu, X, LogIn } from 'lucide-react';
import { useState } from 'react';
import { ThemeToggle } from '@/components/public/theme-toggle';
import { Button, ButtonLink } from '@/components/snn/button';
import Image from '@/components/snn/image';
import Link from '@/components/snn/link';
import { usePathname } from '@/components/snn/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import { useOrganization } from '@/hooks/use-organization';
import { usePortalHome } from '@/hooks/use-portal-home';
import { cn } from '@/lib/utils';
import { avatarUrl } from '@/types/admin';
import type { User } from '@/types/auth';

const NAV_LINKS = [
    { label: 'Home', href: '/' },
    { label: 'About Us', href: '/about' },
    { label: 'Membership', href: '/membership' },
    { label: 'Campaigns', href: '/campaigns' },
    { label: 'Announcements', href: '/announcements' },
    { label: 'Testimonials', href: '/testimonials' },
    { label: 'Contact Us', href: '/contact' },
];

function isActive(pathname: string, href: string): boolean {
    return href === '/'
        ? pathname === '/'
        : pathname === href || pathname.startsWith(`${href}/`);
}

function ProfileLink({
    user,
    href,
    className,
    onNavigate,
}: {
    user: User;
    href: string;
    className?: string;
    onNavigate?: () => void;
}) {
    const getInitials = useInitials();

    return (
        <ButtonLink
            href={href}
            variant="outline"
            size="sm"
            className={cn('max-w-56 gap-2', className)}
            data-testid="public-header-profile"
            aria-label={`Go to dashboard (${user.name})`}
            onClick={onNavigate}
        >
            <Avatar className="size-7 overflow-hidden rounded-full">
                <AvatarImage
                    src={avatarUrl(user.avatar ?? null) ?? undefined}
                    alt={user.name}
                />
                <AvatarFallback className="rounded-full bg-sage text-xs font-semibold text-brand">
                    {getInitials(user.name)}
                </AvatarFallback>
            </Avatar>
            <span className="truncate">{user.name}</span>
        </ButtonLink>
    );
}

function GuestActions({
    className,
    fullWidth = false,
}: {
    className?: string;
    fullWidth?: boolean;
}) {
    return (
        <div className={className} data-testid="public-header-guest-actions">
            <ButtonLink
                href="/login"
                variant="outline"
                size="sm"
                className={fullWidth ? 'w-full' : undefined}
                leftIcon={<LogIn className="h-4 w-4" />}
            >
                {fullWidth ? (
                    'Member Login'
                ) : (
                    <>
                        <span className="xl:hidden">Login</span>
                        <span className="hidden xl:inline">Member Login</span>
                    </>
                )}
            </ButtonLink>
            <ButtonLink
                href="/register"
                variant="primary"
                size="sm"
                className={cn('whitespace-nowrap', fullWidth && 'w-full')}
            >
                Become a Member
            </ButtonLink>
        </div>
    );
}

export function PublicHeader() {
    const organization = useOrganization();
    const [open, setOpen] = useState(false);
    const pathname = usePathname();
    const { auth } = usePage().props;
    const user = (auth?.user ?? null) as User | null;
    const { dashboardHref: homeHref } = usePortalHome();

    return (
        <header className="sticky top-0 z-40 border-b border-sage/70 bg-card">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex h-16 items-center justify-between">
                    <Link
                        href="/"
                        className="flex flex-shrink-0 items-center gap-2"
                    >
                        <Image
                            src={organization.logoUrl}
                            alt={organization.name}
                            width={84}
                            height={56}
                            className="box-content h-14 w-auto rounded-lg p-0.5 dark:bg-white"
                        />
                    </Link>

                    <nav
                        className="hidden items-center gap-0.5 lg:flex xl:gap-1"
                        aria-label="Main navigation"
                    >
                        {NAV_LINKS.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                aria-current={
                                    isActive(pathname, link.href)
                                        ? 'page'
                                        : undefined
                                }
                                className={cn(
                                    'relative rounded-md px-2 py-2 text-sm font-medium whitespace-nowrap text-ink/80 transition-colors hover:bg-sage/50 hover:text-brand xl:px-3',
                                    isActive(pathname, link.href) &&
                                        'bg-sage font-semibold text-brand after:absolute after:inset-x-2 after:-bottom-[9px] after:h-0.5 after:rounded-full after:bg-gold',
                                )}
                            >
                                {link.label}
                            </Link>
                        ))}
                    </nav>

                    <div className="hidden flex-shrink-0 items-center gap-2 whitespace-nowrap lg:flex">
                        <ThemeToggle />
                        {user ? (
                            <ProfileLink user={user} href={homeHref} />
                        ) : (
                            <GuestActions className="flex items-center gap-2" />
                        )}
                    </div>

                    <div className="flex items-center gap-1 lg:hidden">
                        <ThemeToggle />
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-10 w-10 p-0"
                            onClick={() => setOpen(!open)}
                            aria-label="Toggle menu"
                            aria-expanded={open}
                        >
                            {open ? (
                                <X className="h-6 w-6" />
                            ) : (
                                <Menu className="h-6 w-6" />
                            )}
                        </Button>
                    </div>
                </div>
            </div>

            {open && (
                <div className="border-t border-sage/70 bg-card lg:hidden">
                    <nav
                        className="space-y-1 px-4 py-3"
                        aria-label="Mobile navigation"
                    >
                        {NAV_LINKS.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                aria-current={
                                    isActive(pathname, link.href)
                                        ? 'page'
                                        : undefined
                                }
                                className={cn(
                                    'block rounded-md border-l-2 border-transparent px-3 py-2 text-sm font-medium text-ink/80 hover:bg-sage/50 hover:text-brand',
                                    isActive(pathname, link.href) &&
                                        'border-gold bg-sage font-semibold text-brand',
                                )}
                                onClick={() => setOpen(false)}
                            >
                                {link.label}
                            </Link>
                        ))}
                        <div className="flex flex-col gap-2 border-t border-sage/70 pt-3">
                            {user ? (
                                <ProfileLink
                                    user={user}
                                    href={homeHref}
                                    className="w-full justify-start"
                                    onNavigate={() => setOpen(false)}
                                />
                            ) : (
                                <GuestActions
                                    className="flex flex-col gap-2"
                                    fullWidth
                                />
                            )}
                        </div>
                    </nav>
                </div>
            )}
        </header>
    );
}
