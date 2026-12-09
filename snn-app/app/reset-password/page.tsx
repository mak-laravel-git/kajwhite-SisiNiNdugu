"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Lock, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

export default function ResetPasswordPage() {
  const toast = useToast();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setDone(true);
      toast.success("Password reset", "You can now sign in with your new password.");
    }, 600);
  };

  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardContent className="p-8">
          <div className="text-center mb-6">
            <Image src="/logo.svg" alt="SNN" width={56} height={56} className="mx-auto mb-3" />
            <h1 className="text-xl font-bold text-brand">Reset Password</h1>
            <p className="text-sm text-ink/60 mt-1">Enter your new password</p>
          </div>
          {done ? (
            <div className="text-center py-4">
              <CheckCircle2 className="h-12 w-12 text-success mx-auto mb-3" />
              <p className="text-sm text-ink/70">Your password has been reset successfully.</p>
              <Link href="/login" className="inline-block mt-4">
                <Button>Continue to Login</Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input label="New Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} leftIcon={<Lock className="h-4 w-4" />} hint="Minimum 8 characters" />
              <Input label="Confirm Password" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} leftIcon={<Lock className="h-4 w-4" />} />
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Resetting..." : "Reset Password"}
              </Button>
            </form>
          )}
          <div className="mt-6 text-center">
            <Link href="/login" className="inline-flex items-center gap-1 text-sm text-brand hover:underline">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to login
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
