"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X, User, LogIn } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Membership", href: "/membership" },
  { label: "Campaigns", href: "/campaigns" },
  { label: "Announcements", href: "/announcements" },
  { label: "Testimonials", href: "/testimonials" },
  { label: "Contact Us", href: "/contact" },
];

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="bg-white border-b border-sage/70 sticky top-0 z-40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2 flex-shrink-0">
            <Image src="/logo.svg" alt="Sisi Ni Ndugu logo" width={40} height={40} />
            <div className="hidden sm:block">
              <p className="font-bold text-brand text-base leading-tight">Sisi Ni Ndugu</p>
              <p className="text-[10px] text-gold-dark tracking-wider">UMOJA WETU NDIO UDUGU WETU</p>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="px-3 py-2 text-sm font-medium text-ink/80 hover:text-brand hover:bg-sage/50 rounded-md transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2">
            <ButtonLink href="/login" variant="outline" size="sm" leftIcon={<LogIn className="h-4 w-4" />}>
              Member Login
            </ButtonLink>
            <ButtonLink href="/register" variant="primary" size="sm">
              Become a Member
            </ButtonLink>
          </div>

          <button
            className="lg:hidden p-2 text-brand"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden border-t border-sage/70 bg-white">
          <nav className="px-4 py-3 space-y-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="block px-3 py-2 text-sm font-medium text-ink/80 hover:text-brand hover:bg-sage/50 rounded-md"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-3 border-t border-sage/70 flex flex-col gap-2">
              <ButtonLink href="/login" variant="outline" size="sm" className="w-full" leftIcon={<LogIn className="h-4 w-4" />}>
                Member Login
              </ButtonLink>
              <ButtonLink href="/register" variant="primary" size="sm" className="w-full">
                Become a Member
              </ButtonLink>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
