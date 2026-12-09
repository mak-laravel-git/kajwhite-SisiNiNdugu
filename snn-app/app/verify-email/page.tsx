"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { MailCheck, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

export default function VerifyEmailPage() {
  const toast = useToast();
  const [code, setCode] = useState("");
  const [done, setDone] = useState(false);

  const handleVerify = () => {
    if (!code.trim()) {
      toast.error("Please enter the verification code");
      return;
    }
    setDone(true);
    toast.success("Email verified (simulated)");
  };

  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardContent className="p-8">
          <div className="text-center mb-6">
            <Image src="/logo.svg" alt="SNN" width={56} height={56} className="mx-auto mb-3" />
            <MailCheck className="h-10 w-10 text-gold mx-auto mb-2" />
            <h1 className="text-xl font-bold text-brand">Verify Your Email</h1>
            <p className="text-sm text-ink/60 mt-1">
              Enter the 6-digit code sent to your email address. (Simulated — use any code for this prototype.)
            </p>
          </div>
          {done ? (
            <div className="text-center py-4">
              <CheckCircle2 className="h-12 w-12 text-success mx-auto mb-3" />
              <p className="text-sm text-ink/70">Your email has been verified.</p>
              <Link href="/login" className="inline-block mt-4"><Button>Continue to Login</Button></Link>
            </div>
          ) : (
            <div className="space-y-4">
              <input
                type="text"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
                className="block w-full text-center text-2xl font-bold tracking-[0.5em] rounded-md border border-sage bg-white px-3.5 py-3 text-ink focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
              />
              <Button onClick={handleVerify} className="w-full">Verify Email</Button>
              <button onClick={() => toast.info("Code resent (simulated)")} className="block w-full text-center text-sm text-brand hover:underline">
                Resend code
              </button>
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
