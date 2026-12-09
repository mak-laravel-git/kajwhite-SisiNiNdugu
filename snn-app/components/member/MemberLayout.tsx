"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import {
  LayoutDashboard, User, Users, HeartHandshake, BadgeCheck, DollarSign,
  Megaphone, Wallet, Receipt, AlertCircle, FileText, Gift, MessageSquare,
  Bell, Settings, Shield, LogOut, Menu, X, ChevronDown, Search
} from "lucide-react";
import { cn, membershipStatusLabel } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { RoleSwitcher } from "@/components/RoleSwitcher";
import { StatusBadge } from "@/components/ui/Badge";

const NAV = [
  { label: "Dashboard", href: "/member/dashboard", icon: LayoutDashboard },
  { label: "My Profile", href: "/member/profile", icon: User },
  { label: "Family Information", href: "/member/family", icon: Users },
  { label: "Next of Kin", href: "/member/next-of-kin", icon: HeartHandshake },
  { label: "Membership Status", href: "/member/membership", icon: BadgeCheck },
  { label: "Joining Fee", href: "/member/joining-fee", icon: DollarSign },
  { label: "Bereavement Campaigns", href: "/member/campaigns", icon: Megaphone },
  { label: "My Contributions", href: "/member/contributions", icon: Wallet },
  { label: "Outstanding Contributions", href: "/member/outstanding", icon: AlertCircle },
  { label: "Payment History", href: "/member/payment-history", icon: Receipt },
  { label: "Receipts", href: "/member/receipts", icon: FileText },
  { label: "Bereavement Claims", href: "/member/claims", icon: Gift },
  { label: "Fund Distribution", href: "/member/distributions", icon: DollarSign },
  { label: "Announcements", href: "/member/announcements", icon: Megaphone },
  { label: "Testimonials", href: "/member/testimonials", icon: MessageSquare },
  { label: "Notifications", href: "/member/notifications", icon: Bell },
  { label: "Account Settings", href: "/member/settings", icon: Settings },
  { label: "Security", href: "/member/security", icon: Shield },
];

export function MemberLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { data } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const member = user?.memberId ? data.members.find((m) => m.id === user.memberId) : null;
  const unreadNotifs = data.notifications.filter((n) => n.userId === user?.id && !n.read).length;

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const Sidebar = (
    <aside className="w-64 bg-brand text-white flex flex-col h-full">
      <div className="p-4 border-b border-white/10">
        <Link href="/member/dashboard" className="flex items-center gap-2">
          <div className="bg-white rounded-full p-1">
            <Image src="/logo.svg" alt="SNN" width={28} height={28} />
          </div>
          <div>
            <p className="font-bold text-sm">Sisi Ni Ndugu</p>
            <p className="text-[9px] text-gold tracking-wider">MEMBER PORTAL</p>
          </div>
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5" aria-label="Member navigation">
        {NAV.map((item) => {
          const active = pathname === item.href || (item.href !== "/member/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors",
                active ? "bg-white/15 text-white font-medium" : "text-ivory/70 hover:bg-white/10 hover:text-white"
              )}
            >
              <item.icon className="h-4 w-4 flex-shrink-0" />
              <span className="truncate">{item.label}</span>
              {item.href === "/member/notifications" && unreadNotifs > 0 && (
                <span className="ml-auto bg-gold text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 min-w-5 text-center">
                  {unreadNotifs}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-white/10">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-ivory/70 hover:bg-white/10 hover:text-white transition-colors"
        >
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-ivory flex">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex flex-shrink-0 sticky top-0 h-screen">{Sidebar}</div>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
          <div className="relative z-10 h-full">{Sidebar}</div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top header */}
        <header className="bg-white border-b border-sage/70 sticky top-0 z-30">
          <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-brand"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex-1 max-w-md hidden sm:block">
              <p className="text-sm text-ink/60">
                Welcome back, <span className="font-semibold text-brand">{member?.fullName}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <RoleSwitcher />
              <Link
                href="/member/notifications"
                className="relative p-2 text-brand/70 hover:text-brand hover:bg-sage/50 rounded-md"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadNotifs > 0 && (
                  <span className="absolute top-1 right-1 bg-error text-white text-[9px] font-bold rounded-full px-1.5 py-0.5 min-w-4 text-center">
                    {unreadNotifs}
                  </span>
                )}
              </Link>
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 p-1 rounded-md hover:bg-sage/50"
                >
                  <div className="w-8 h-8 rounded-full bg-brand text-white flex items-center justify-center text-sm font-semibold">
                    {member?.fullName.charAt(0) ?? "U"}
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-ink/40" />
                </button>
                {profileOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} aria-hidden="true" />
                    <div className="absolute right-0 mt-1 w-56 bg-white rounded-md shadow-lg border border-sage/70 z-50 py-1">
                      <div className="px-3 py-2 border-b border-sage/70">
                        <p className="text-sm font-semibold text-ink truncate">{member?.fullName}</p>
                        <p className="text-xs text-ink/50 truncate">{user?.email}</p>
                        {member && (
                          <div className="mt-2">
                            <StatusBadge status={member.status} labelMap={membershipStatusLabel} />
                          </div>
                        )}
                      </div>
                      <Link href="/member/profile" onClick={() => setProfileOpen(false)} className="block px-3 py-2 text-sm text-ink hover:bg-sage/50">My Profile</Link>
                      <Link href="/member/settings" onClick={() => setProfileOpen(false)} className="block px-3 py-2 text-sm text-ink hover:bg-sage/50">Account Settings</Link>
                      <button onClick={handleLogout} className="w-full text-left px-3 py-2 text-sm text-error hover:bg-error-soft">Logout</button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
