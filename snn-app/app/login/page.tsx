"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Mail, Lock, LogIn, Info, UserCircle, ShieldCheck, UserPlus, Clock, AlertCircle, UserX, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/Toast";

const DEMO_ACCOUNTS = [
  { id: "u-admin-1", label: "Administrator 1", email: "admin@snn.example", password: "Admin123!", role: "admin", icon: ShieldCheck, color: "text-brand" },
  { id: "u-admin-2", label: "Administrator 2", email: "admin2@snn.example", password: "Admin123!", role: "admin", icon: ShieldCheck, color: "text-brand" },
  { id: "u-member-1", label: "Eligible Member", email: "member@snn.example", password: "Member123!", role: "member", icon: UserCircle, color: "text-success" },
  { id: "u-probation", label: "Probationary Member", email: "probation@snn.example", password: "Member123!", role: "member", icon: Clock, color: "text-info" },
  { id: "u-pending", label: "Pending Applicant", email: "pending@snn.example", password: "Member123!", role: "member", icon: UserPlus, color: "text-pending" },
  { id: "u-overdue", label: "Overdue Member", email: "overdue@snn.example", password: "Member123!", role: "member", icon: AlertCircle, color: "text-overdue" },
  { id: "u-removed", label: "Removed Member", email: "removed@snn.example", password: "Member123!", role: "member", icon: UserX, color: "text-error" },
  { id: "u-rejected", label: "Rejected Applicant", email: "rejected@snn.example", password: "Member123!", role: "member", icon: XCircle, color: "text-error" },
];

export default function LoginPage() {
  const router = useRouter();
  const { user, login, loginAs } = useAuth();
  const { data } = useStore();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      router.push(user.role === "admin" ? "/admin/dashboard" : "/member/dashboard");
    }
  }, [user, router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    setTimeout(() => {
      const result = login(email, password);
      if (result.success) {
        const u = data.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
        toast.success("Welcome back", `Signed in as ${u?.name ?? email}`);
        router.push(u?.role === "admin" ? "/admin/dashboard" : "/member/dashboard");
      } else {
        setError(result.error || "Login failed");
      }
      setLoading(false);
    }, 400);
  };

  const handleDemoLogin = (acc: typeof DEMO_ACCOUNTS[number]) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setLoading(true);
    setTimeout(() => {
      loginAs(acc.id);
      toast.success("Demo login", `Signed in as ${acc.label}`);
      router.push(acc.role === "admin" ? "/admin/dashboard" : "/member/dashboard");
    }, 300);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-ivory">
      {/* Left panel — branding */}
      <div className="lg:w-1/2 bg-brand text-white p-8 lg:p-12 flex flex-col justify-between">
        <div>
          <Link href="/" className="flex items-center gap-2">
            <div className="bg-white rounded-full p-1.5">
              <Image src="/logo.svg" alt="SNN logo" width={36} height={36} />
            </div>
            <div>
              <p className="font-bold text-base">Sisi Ni Ndugu</p>
              <p className="text-[10px] text-gold tracking-wider">UMOJA WETU NDIO UDUGU WETU</p>
            </div>
          </Link>
        </div>
        <div className="my-12 lg:my-0">
          <h1 className="text-3xl lg:text-4xl font-bold leading-tight">
            Welcome back to <span className="text-gold">our community</span>
          </h1>
          <p className="mt-3 text-ivory/70 max-w-md">
            Sign in to your SNN account to view campaigns, contribute, and access your member or administrator portal.
          </p>
        </div>
        <p className="text-xs text-ivory/50">
          © {new Date().getFullYear()} Sisi Ni Ndugu · Prototype for UI/UX review
        </p>
      </div>

      {/* Right panel — login form */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-brand">Sign in</h2>
            <p className="text-sm text-ink/60 mt-1">Enter your credentials to access your account</p>
          </div>

          <Card className="mb-6">
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                  label="Email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftIcon={<Mail className="h-4 w-4" />}
                  placeholder="you@example.com"
                  error={error}
                />
                <Input
                  label="Password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  leftIcon={<Lock className="h-4 w-4" />}
                  placeholder="••••••••"
                />
                <div className="flex items-center justify-between text-sm">
                  <label className="flex items-center gap-2 text-ink/70">
                    <input type="checkbox" className="rounded border-sage" />
                    Remember me
                  </label>
                  <Link href="/forgot-password" className="text-brand hover:underline">Forgot password?</Link>
                </div>
                <Button type="submit" className="w-full" disabled={loading} leftIcon={<LogIn className="h-4 w-4" />}>
                  {loading ? "Signing in..." : "Sign In"}
                </Button>
              </form>
              <p className="text-center text-sm text-ink/60 mt-4">
                Don't have an account?{" "}
                <Link href="/register" className="text-brand font-medium hover:underline">Become a Member</Link>
              </p>
            </CardContent>
          </Card>

          {/* Demo accounts */}
          <Card className="border-gold/30 bg-gold/5">
            <CardContent>
              <div className="flex items-start gap-2 mb-3">
                <Info className="h-4 w-4 text-gold-dark flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-brand">Demo accounts</p>
                  <p className="text-xs text-ink/60">Click any account below to sign in instantly. Demo accounts are provided for prototype review only.</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.id}
                    onClick={() => handleDemoLogin(acc)}
                    disabled={loading}
                    className="flex items-center gap-2 p-2.5 rounded-md border border-sage/70 bg-white hover:border-brand hover:bg-sage/50 transition-colors text-left disabled:opacity-50"
                  >
                    <acc.icon className={`h-4 w-4 flex-shrink-0 ${acc.color}`} />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ink truncate">{acc.label}</p>
                      <p className="text-[10px] text-ink/50 truncate">{acc.email}</p>
                    </div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
