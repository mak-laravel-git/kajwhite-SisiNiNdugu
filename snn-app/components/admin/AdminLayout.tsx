"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import {
  LayoutDashboard, UserPlus, Users, BadgeCheck, DollarSign, Gift, Megaphone,
  Wallet, CheckCircle2, AlertCircle, DollarSign as Distribution, Receipt,
  FileText, MessageSquare, BarChart3, Upload, Mail, Globe, Settings, LogOut,
  Menu, ChevronDown, Bell, Shield, Building2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { RoleSwitcher } from "@/components/RoleSwitcher";

const NAV = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Membership Applications", href: "/admin/applications", icon: UserPlus },
  { label: "Members", href: "/admin/members", icon: Users },
  { label: "Membership Eligibility", href: "/admin/membership-eligibility", icon: BadgeCheck },
  { label: "Joining Fees", href: "/admin/joining-fees", icon: DollarSign },
  { label: "Bereavement Claims", href: "/admin/claims", icon: Gift },
  { label: "Campaigns", href: "/admin/campaigns", icon: Megaphone },
  { label: "Contributions", href: "/admin/contributions", icon: Wallet },
  { label: "Payment Verification", href: "/admin/payment-verification", icon: CheckCircle2 },
  { label: "Outstanding Contributions", href: "/admin/outstanding", icon: AlertCircle },
  { label: "Fund Distribution", href: "/admin/distributions", icon: Distribution },
  { label: "Administrative Fees", href: "/admin/administrative-fees", icon: Receipt },
  { label: "Death Announcements", href: "/admin/announcements", icon: FileText },
  { label: "Testimonials", href: "/admin/testimonials", icon: MessageSquare },
  { label: "Reports", href: "/admin/reports", icon: BarChart3 },
  { label: "Data Import", href: "/admin/data-import", icon: Upload },
  { label: "Email Notifications", href: "/admin/email-notifications", icon: Mail },
  { label: "Website Content", href: "/admin/website-content", icon: Globe },
  { label: "Contact Messages", href: "/admin/contact-messages", icon: MessageSquare },
  { label: "Settings", href: "/admin/settings", icon: Settings },
  { label: "My Profile", href: "/admin/profile", icon: Building2 },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { data } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const unreadNotifs = data.notifications.filter((n) => n.userId === user?.id && !n.read).length;

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const Sidebar = (
    <aside className="w-64 bg-brand text-white flex flex-col h-full">
      <div className="p-4 border-b border-white/10">
        <Link href="/admin/dashboard" className="flex items-center gap-2">
          <div className="bg-white rounded-full p-1">
            <Image src="/logo.svg" alt="SNN" width={28} height={28} />
          </div>
          <div>
            <p className="font-bold text-sm">Sisi Ni Ndugu</p>
            <p className="text-[9px] text-gold tracking-wider">ADMIN PORTAL</p>
          </div>
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5" aria-label="Admin navigation">
        {NAV.map((item) => {
          const active = pathname === item.href || (item.href !== "/admin/dashboard" && pathname.startsWith(item.href));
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
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-white/10">
        <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-ivory/70 hover:bg-white/10 hover:text-white transition-colors">
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-ivory flex">
      <div className="hidden lg:flex flex-shrink-0 sticky top-0 h-screen">{Sidebar}</div>

      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
          <div className="relative z-10 h-full">{Sidebar}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-sage/70 sticky top-0 z-30">
          <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 text-brand" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex-1 hidden sm:block">
              <p className="text-sm text-ink/60">
                Signed in as <span className="font-semibold text-brand">{user?.name}</span> <span className="text-xs text-gold-dark">· Administrator</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <RoleSwitcher />
              <Link href="/admin/notifications" className="relative p-2 text-brand/70 hover:text-brand hover:bg-sage/50 rounded-md" aria-label="Notifications">
                <Bell className="h-5 w-5" />
                {unreadNotifs > 0 && (
                  <span className="absolute top-1 right-1 bg-error text-white text-[9px] font-bold rounded-full px-1.5 py-0.5 min-w-4 text-center">{unreadNotifs}</span>
                )}
              </Link>
              <div className="relative">
                <button onClick={() => setProfileOpen(!profileOpen)} className="flex items-center gap-2 p-1 rounded-md hover:bg-sage/50">
                  <div className="w-8 h-8 rounded-full bg-brand text-white flex items-center justify-center text-sm font-semibold">
                    {user?.name.charAt(0) ?? "A"}
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-ink/40" />
                </button>
                {profileOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} aria-hidden="true" />
                    <div className="absolute right-0 mt-1 w-56 bg-white rounded-md shadow-lg border border-sage/70 z-50 py-1">
                      <div className="px-3 py-2 border-b border-sage/70">
                        <p className="text-sm font-semibold text-ink truncate">{user?.name}</p>
                        <p className="text-xs text-ink/50 truncate">{user?.email}</p>
                      </div>
                      <Link href="/admin/profile" onClick={() => setProfileOpen(false)} className="block px-3 py-2 text-sm text-ink hover:bg-sage/50">My Profile</Link>
                      <Link href="/admin/settings" onClick={() => setProfileOpen(false)} className="block px-3 py-2 text-sm text-ink hover:bg-sage/50">Settings</Link>
                      <button onClick={handleLogout} className="w-full text-left px-3 py-2 text-sm text-error hover:bg-error-soft">Logout</button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
