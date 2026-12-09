"use client";

import React, { useMemo } from "react";
import { Quote } from "lucide-react";
import { PublicLayout } from "@/components/public/PublicLayout";
import { Card, CardContent } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";

export default function TestimonialsPage() {
  const { data } = useStore();
  const approved = useMemo(
    () => data.testimonials.filter((t) => t.status === "approved"),
    [data.testimonials]
  );

  return (
    <PublicLayout>
      <section className="bg-brand text-white py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <Quote className="h-10 w-10 text-gold mx-auto mb-3" />
          <p className="text-sm font-semibold text-gold uppercase tracking-wider">Testimonials</p>
          <h1 className="mt-2 text-3xl md:text-4xl font-bold">Words from our community</h1>
          <p className="mt-2 text-ivory/80 max-w-2xl mx-auto">
            Read what members of Sisi Ni Ndugu have to say about their experience.
          </p>
        </div>
      </section>

      <section className="py-10 bg-ivory">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {approved.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {approved.map((t) => (
                <Card key={t.id} className="flex flex-col h-full">
                  <CardContent className="flex-1 flex flex-col">
                    <Quote className="h-8 w-8 text-gold/40 mb-3" />
                    <p className="text-sm text-ink/80 leading-relaxed italic flex-1">{t.content}</p>
                    <div className="mt-4 pt-4 border-t border-sage/70 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-sage flex items-center justify-center text-brand font-semibold">
                        {t.authorName.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-brand">{t.authorName}</p>
                        <p className="text-xs text-ink/50">SNN Member · {formatDate(t.submittedAt)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <EmptyState
                title="No testimonials yet"
                description="Member testimonials will appear here once approved."
              />
            </Card>
          )}

          <div className="mt-10 text-center bg-sage/30 rounded-lg p-8">
            <h2 className="text-xl font-bold text-brand">Share your story</h2>
            <p className="mt-2 text-sm text-ink/70 max-w-md mx-auto">
              Members can submit testimonials about their experience with Sisi Ni Ndugu. Submitted testimonials are reviewed by administrators before being published.
            </p>
            <div className="mt-4 flex flex-wrap gap-3 justify-center">
              <ButtonLink href="/login" variant="primary">Member Login</ButtonLink>
              <ButtonLink href="/register" variant="outline">Become a Member</ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
