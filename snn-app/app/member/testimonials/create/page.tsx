"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { MemberPage } from "@/components/member/MemberPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/Toast";
import { generateId } from "@/lib/utils";
import type { Testimonial } from "@/lib/types";

export default function CreateTestimonialPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { data, dispatch } = useStore();
  const toast = useToast();
  const actualMember = user?.memberId ? data.members.find((m) => m.id === user.memberId) ?? null : null;
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!actualMember) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (content.trim().length < 20) {
      toast.error("Testimonial must be at least 20 characters");
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      const now = new Date().toISOString();
      const newT: Testimonial = {
        id: generateId("t"),
        memberId: actualMember.id,
        authorName: actualMember.fullName,
        content: content.trim(),
        submittedAt: now,
        status: "pending_review",
        adminNotes: "",
      };
      dispatch({ type: "ADD_TESTIMONIAL", testimonial: newT });
      toast.success("Testimonial submitted", "Your testimonial is now pending administrative review.");
      setSubmitting(false);
      router.push("/member/testimonials");
    }, 600);
  };

  return (
    <MemberPage
      title="Write a Testimonial"
      description="Share your experience with the SNN community"
      breadcrumbs={[{ label: "Dashboard", href: "/member/dashboard" }, { label: "Testimonials", href: "/member/testimonials" }, { label: "New" }]}
    >
      <div className="max-w-2xl">
        <Card>
          <CardHeader><CardTitle>Your Testimonial</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Textarea
                label="Testimonial"
                required
                rows={6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Share your experience with Sisi Ni Ndugu... (minimum 20 characters)"
              />
              <div className="bg-sage/40 rounded-md p-3">
                <p className="text-xs text-ink/70">
                  Your testimonial will be reviewed by an administrator before being published on the public website.
                  Submitted testimonials appear with your name as the author.
                </p>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-sage/70">
                <Button type="button" variant="outline" onClick={() => router.push("/member/testimonials")}>Cancel</Button>
                <Button type="submit" disabled={submitting} leftIcon={<Send className="h-4 w-4" />}>{submitting ? "Submitting..." : "Submit Testimonial"}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </MemberPage>
  );
}
