import { Mail, Phone, MessageCircle } from 'lucide-react';
import React from 'react';
import Image from '@/components/snn/image';
import Link from '@/components/snn/link';

export function PublicFooter() {
    return (
        <footer className="mt-16 bg-brand text-ivory">
            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
                    {/* Logo + description */}
                    <div>
                        <div className="mb-3 flex items-center gap-2">
                            <div className="rounded-full bg-white p-1">
                                <Image
                                    src="/logo.svg"
                                    alt="SNN logo"
                                    width={40}
                                    height={40}
                                />
                            </div>
                            <div>
                                <p className="text-base font-bold">
                                    Sisi Ni Ndugu
                                </p>
                                <p className="text-[10px] tracking-wider text-gold">
                                    UMOJA WETU NDIO UDUGU WETU
                                </p>
                            </div>
                        </div>
                        <p className="text-sm leading-relaxed text-ivory/70">
                            A Tanzanian community-based bereavement support
                            group serving Washington DC, Maryland, and Virginia.
                            Together, we are family.
                        </p>
                    </div>

                    {/* Quick links */}
                    <div>
                        <h3 className="mb-3 text-sm font-semibold tracking-wider text-gold uppercase">
                            Quick Links
                        </h3>
                        <ul className="space-y-2 text-sm">
                            <li>
                                <Link
                                    href="/about"
                                    className="text-ivory/80 hover:text-white"
                                >
                                    About Us
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/membership"
                                    className="text-ivory/80 hover:text-white"
                                >
                                    Membership
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/campaigns"
                                    className="text-ivory/80 hover:text-white"
                                >
                                    Bereavement Campaigns
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/announcements"
                                    className="text-ivory/80 hover:text-white"
                                >
                                    Announcements
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/testimonials"
                                    className="text-ivory/80 hover:text-white"
                                >
                                    Testimonials
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/faq"
                                    className="text-ivory/80 hover:text-white"
                                >
                                    FAQ
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Membership links */}
                    <div>
                        <h3 className="mb-3 text-sm font-semibold tracking-wider text-gold uppercase">
                            Membership
                        </h3>
                        <ul className="space-y-2 text-sm">
                            <li>
                                <Link
                                    href="/register"
                                    className="text-ivory/80 hover:text-white"
                                >
                                    Become a Member
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/login"
                                    className="text-ivory/80 hover:text-white"
                                >
                                    Member Login
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/membership"
                                    className="text-ivory/80 hover:text-white"
                                >
                                    Membership Info
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/privacy-policy"
                                    className="text-ivory/80 hover:text-white"
                                >
                                    Privacy Policy
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/terms-and-conditions"
                                    className="text-ivory/80 hover:text-white"
                                >
                                    Terms &amp; Conditions
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Contact */}
                    <div>
                        <h3 className="mb-3 text-sm font-semibold tracking-wider text-gold uppercase">
                            Contact
                        </h3>
                        <ul className="space-y-3 text-sm">
                            <li className="flex items-start gap-2">
                                <Mail className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
                                <a
                                    href="mailto:ssnindugu@gmail.com"
                                    className="break-all text-ivory/80 hover:text-white"
                                >
                                    ssnindugu@gmail.com
                                </a>
                            </li>
                            <li className="flex items-start gap-2">
                                <MessageCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
                                <div>
                                    <a
                                        href="https://wa.me/13012817158"
                                        className="block text-ivory/80 hover:text-white"
                                    >
                                        +1 301-281-7158
                                    </a>
                                    <a
                                        href="https://wa.me/12407959070"
                                        className="block text-ivory/80 hover:text-white"
                                    >
                                        +1 240-795-9070
                                    </a>
                                </div>
                            </li>
                            <li className="flex items-start gap-2">
                                <Phone className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
                                <span className="text-ivory/80">
                                    Washington DC · Maryland · Virginia
                                </span>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-ivory/15 pt-6 text-xs text-ivory/60 sm:flex-row">
                    <p>
                        © {new Date().getFullYear()} Sisi Ni Ndugu. All rights
                        reserved. Prototype for UI/UX review.
                    </p>
                    <div className="flex items-center gap-4">
                        <Link
                            href="/privacy-policy"
                            className="hover:text-white"
                        >
                            Privacy
                        </Link>
                        <Link
                            href="/terms-and-conditions"
                            className="hover:text-white"
                        >
                            Terms
                        </Link>
                        <Link href="/contact" className="hover:text-white">
                            Contact
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
