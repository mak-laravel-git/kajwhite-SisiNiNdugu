import { Menu, X, LogIn } from 'lucide-react';
import React, { useState } from 'react';
import { Button, ButtonLink } from '@/components/snn/button';
import Image from '@/components/snn/image';
import Link from '@/components/snn/link';
import { usePathname } from '@/components/snn/navigation';
import { cn } from '@/lib/utils';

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

export function PublicHeader() {
    const [open, setOpen] = useState(false);
    const pathname = usePathname();

    return (
        <header className="sticky top-0 z-40 border-b border-sage/70 bg-white">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex h-16 items-center justify-between">
                    <Link
                        href="/"
                        className="flex flex-shrink-0 items-center gap-2"
                    >
                        <Image
                            src="/logo.svg"
                            alt="Sisi Ni Ndugu logo"
                            width={40}
                            height={40}
                        />
                        <div className="hidden sm:block">
                            <p className="text-base leading-tight font-bold text-brand">
                                Sisi Ni Ndugu
                            </p>
                            <p className="hidden text-[10px] tracking-wider text-gold-dark xl:block">
                                UMOJA WETU NDIO UDUGU WETU
                            </p>
                        </div>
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
                        <ButtonLink
                            href="/login"
                            variant="outline"
                            size="sm"
                            leftIcon={<LogIn className="h-4 w-4" />}
                        >
                            <span className="xl:hidden">Login</span>
                            <span className="hidden xl:inline">
                                Member Login
                            </span>
                        </ButtonLink>
                        <ButtonLink
                            href="/register"
                            variant="primary"
                            size="sm"
                            className="whitespace-nowrap"
                        >
                            Become a Member
                        </ButtonLink>
                    </div>

                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-10 w-10 p-0 lg:hidden"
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

            {/* Mobile drawer */}
            {open && (
                <div className="border-t border-sage/70 bg-white lg:hidden">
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
                            <ButtonLink
                                href="/login"
                                variant="outline"
                                size="sm"
                                className="w-full"
                                leftIcon={<LogIn className="h-4 w-4" />}
                            >
                                Member Login
                            </ButtonLink>
                            <ButtonLink
                                href="/register"
                                variant="primary"
                                size="sm"
                                className="w-full"
                            >
                                Become a Member
                            </ButtonLink>
                        </div>
                    </nav>
                </div>
            )}
        </header>
    );
}
