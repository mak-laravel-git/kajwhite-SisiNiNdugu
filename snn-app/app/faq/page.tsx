"use client";

import React, { useState, useMemo } from "react";
import { HelpCircle, Search } from "lucide-react";
import { PublicLayout } from "@/components/public/PublicLayout";
import { Card, CardContent } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { ButtonLink } from "@/components/ui/Button";
import { useStore } from "@/lib/store";

export default function FAQPage() {
  const { data } = useStore();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [open, setOpen] = useState<string | null>(null);

  const categories = useMemo(() => {
    const cats = new Set(data.websiteContent.faqItems.map((f) => f.category));
    return ["All", ...Array.from(cats)];
  }, [data.websiteContent.faqItems]);

  const filtered = useMemo(() => {
    return data.websiteContent.faqItems.filter((f) => {
      if (activeCategory !== "All" && f.category !== activeCategory) return false;
      if (search && !f.question.toLowerCase().includes(search.toLowerCase()) && !f.answer.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [data.websiteContent.faqItems, activeCategory, search]);

  return (
    <PublicLayout>
      <section className="bg-brand text-white py-12 md:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <HelpCircle className="h-10 w-10 text-gold mx-auto mb-3" />
          <h1 className="text-3xl md:text-4xl font-bold">Frequently Asked Questions</h1>
          <p className="mt-2 text-ivory/80 max-w-2xl mx-auto">
            Find answers to common questions about Sisi Ni Ndugu membership, contributions, and bereavement support.
          </p>
        </div>
      </section>

      <section className="py-10 bg-ivory">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Card className="mb-6">
            <CardContent className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink/40" />
                <Input
                  placeholder="Search questions..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => (
                  <button
                    key={c}
                    onClick={() => setActiveCategory(c)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                      activeCategory === c
                        ? "bg-brand text-white"
                        : "bg-sage text-brand hover:bg-brand-100"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="space-y-3">
            {filtered.map((item, i) => {
              const id = `${item.category}-${i}`;
              const isOpen = open === id;
              return (
                <Card key={i}>
                  <button
                    onClick={() => setOpen(isOpen ? null : id)}
                    className="w-full text-left p-5 flex items-center justify-between gap-4"
                    aria-expanded={isOpen}
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-gold-dark uppercase tracking-wider mb-1">{item.category}</p>
                      <p className="font-semibold text-brand text-sm">{item.question}</p>
                    </div>
                    <span className={`flex-shrink-0 text-brand transition-transform ${isOpen ? "rotate-45" : ""}`}>
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                        <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 -mt-1">
                      <p className="text-sm text-ink/70 leading-relaxed">{item.answer}</p>
                    </div>
                  )}
                </Card>
              );
            })}
            {filtered.length === 0 && (
              <Card>
                <CardContent className="text-center py-10 text-ink/60">
                  No questions match your search.
                </CardContent>
              </Card>
            )}
          </div>

          <div className="mt-10 text-center bg-sage/30 rounded-lg p-8">
            <h2 className="text-xl font-bold text-brand">Still have questions?</h2>
            <p className="mt-2 text-sm text-ink/70 max-w-md mx-auto">
              Our team is here to help. Reach out and we'll get back to you as soon as possible.
            </p>
            <div className="mt-4 flex flex-wrap gap-3 justify-center">
              <ButtonLink href="/contact" variant="primary">Contact Us</ButtonLink>
              <ButtonLink href="/register" variant="outline">Become a Member</ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
