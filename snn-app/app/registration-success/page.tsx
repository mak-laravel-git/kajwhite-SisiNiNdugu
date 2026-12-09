"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, ArrowRight, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";

export default function RegistrationSuccessPage() {
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    // Auto-redirect to dashboard after 5 seconds
    const t = setTimeout(() => {
      if (user) router.push(user.role === "admin" ? "/admin/dashboard" : "/member/dashboard");
    }, 5000);
    return () => clearTimeout(t);
  }, [user, router]);

  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center p-4">
      <Card className="max-w-lg w-full">
        <CardContent className="p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-success-soft flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="h-9 w-9 text-success" />
          </div>
          <Image src="/logo.svg" alt="SNN" width={60} height={60} className="mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-brand">Application Submitted!</h1>
          <p className="mt-2 text-sm text-ink/70">
            Thank you for applying to join Sisi Ni Ndugu. Your application has been received and is now under review by our administrators.
          </p>

          <div className="mt-6 bg-sage/40 rounded-md p-4 text-left">
            <div className="flex items-start gap-2">
              <Clock className="h-4 w-4 text-gold flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-brand">What happens next?</p>
                <ul className="mt-2 space-y-1.5 text-xs text-ink/70">
                  <li>• You'll get immediate access to your pending applicant dashboard</li>
                  <li>• Administrators will review your application</li>
                  <li>• Upon approval, you'll receive a membership number</li>
                  <li>• Your 90-day probationary period begins after approval</li>
                  <li>• You'll need to pay the $20 joining fee (configurable timing)</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <ButtonLink href="/member/dashboard" className="w-full" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Go to My Dashboard
            </ButtonLink>
          </div>
          <p className="text-xs text-ink/50 mt-3">You will be redirected automatically in a few seconds...</p>
          <p className="text-xs text-ink/50 mt-4">
            <Link href="/" className="hover:underline">Return to home page</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
