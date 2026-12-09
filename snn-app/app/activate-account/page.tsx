"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { UserCheck, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

export default function ActivateAccountPage() {
  const toast = useToast();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);

  const handleActivate = () => {
    if (!token.trim()) return toast.error("Please enter your activation token");
    if (password.length < 8) return toast.error("Password must be at least 8 characters");
    if (password !== confirm) return toast.error("Passwords do not match");
    setDone(true);
    toast.success("Account activated (simulated)");
  };

  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardContent className="p-8">
          <div className="text-center mb-6">
            <Image src="/logo.svg" alt="SNN" width={56} height={56} className="mx-auto mb-3" />
            <UserCheck className="h-10 w-10 text-gold mx-auto mb-2" />
            <h1 className="text-xl font-bold text-brand">Activate Your Account</h1>
            <p className="text-sm text-ink/60 mt-1">
              Existing members: enter the activation token sent to you and set a password to access your account.
            </p>
          </div>
          {done ? (
            <div className="text-center py-4">
              <CheckCircle2 className="h-12 w-12 text-success mx-auto mb-3" />
              <p className="text-sm text-ink/70">Your account has been activated. You can now sign in.</p>
              <Link href="/login" className="inline-block mt-4"><Button>Continue to Login</Button></Link>
            </div>
          ) : (
            <div className="space-y-4">
              <Input label="Activation Token" required value={token} onChange={(e) => setToken(e.target.value)} placeholder="Enter your activation token" />
              <Input label="New Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} hint="Minimum 8 characters" />
              <Input label="Confirm Password" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              <Button onClick={handleActivate} className="w-full">Activate Account</Button>
            </div>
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
