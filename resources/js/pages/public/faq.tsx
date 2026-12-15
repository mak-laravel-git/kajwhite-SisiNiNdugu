import { HelpCircle, Search } from 'lucide-react';
import React, { useState, useMemo } from 'react';
import { PublicLayout } from '@/components/public/public-layout';
import { Button } from '@/components/snn/button';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { Input } from '@/components/snn/input';
import { usePortalHome } from '@/hooks/use-portal-home';
import { useStore } from '@/lib/store';

export default function FAQPage() {
    const { isGuest } = usePortalHome();
    const { data } = useStore();
    const [search, setSearch] = useState('');
    const [activeCategory, setActiveCategory] = useState('All');
    const [open, setOpen] = useState<string | null>(null);

    const categories = useMemo(() => {
        const cats = new Set(
            data.websiteContent.faqItems.map((f) => f.category),
        );

        return ['All', ...Array.from(cats)];
    }, [data.websiteContent.faqItems]);

    const filtered = useMemo(() => {
        return data.websiteContent.faqItems.filter((f) => {
            if (activeCategory !== 'All' && f.category !== activeCategory) {
                return false;
            }

            if (
                search &&
                !f.question.toLowerCase().includes(search.toLowerCase()) &&
                !f.answer.toLowerCase().includes(search.toLowerCase())
            ) {
                return false;
            }

            return true;
        });
    }, [data.websiteContent.faqItems, activeCategory, search]);

    return (
        <PublicLayout>
            <section className="bg-brand py-12 text-white md:py-16">
                <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
                    <HelpCircle className="mx-auto mb-3 h-10 w-10 text-gold" />
                    <h1 className="text-3xl font-bold md:text-4xl">
                        Frequently Asked Questions
                    </h1>
                    <p className="mx-auto mt-2 max-w-2xl text-ivory/80">
                        Find answers to common questions about Sisi Ni Ndugu
                        membership, contributions, and bereavement support.
                    </p>
                </div>
            </section>

            <section className="bg-ivory py-10">
                <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                    <Card className="mb-6">
                        <CardContent className="space-y-4">
                            <div className="relative">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                                <Input
                                    placeholder="Search questions..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="pl-10"
                                />
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {categories.map((c) => (
                                    <Button
                                        key={c}
                                        size="sm"
                                        variant={
                                            activeCategory === c
                                                ? 'primary'
                                                : 'secondary'
                                        }
                                        className="h-auto rounded-full px-3 py-1.5"
                                        onClick={() => setActiveCategory(c)}
                                    >
                                        {c}
                                    </Button>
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
                                    <Button
                                        variant="ghost"
                                        onClick={() =>
                                            setOpen(isOpen ? null : id)
                                        }
                                        className="h-auto w-full justify-between gap-4 rounded-lg p-5 text-left font-normal whitespace-normal hover:bg-transparent"
                                        aria-expanded={isOpen}
                                    >
                                        <div className="min-w-0">
                                            <p className="mb-1 text-xs tracking-wider text-gold-dark uppercase">
                                                {item.category}
                                            </p>
                                            <p className="text-sm font-semibold text-brand">
                                                {item.question}
                                            </p>
                                        </div>
                                        <span
                                            className={`flex-shrink-0 text-brand transition-transform ${isOpen ? 'rotate-45' : ''}`}
                                        >
                                            <svg
                                                width="20"
                                                height="20"
                                                viewBox="0 0 20 20"
                                                fill="none"
                                            >
                                                <path
                                                    d="M10 4v12M4 10h12"
                                                    stroke="currentColor"
                                                    strokeWidth="2"
                                                    strokeLinecap="round"
                                                />
                                            </svg>
                                        </span>
                                    </Button>
                                    {isOpen && (
                                        <div className="-mt-1 px-5 pb-5">
                                            <p className="text-sm leading-relaxed text-ink/70">
                                                {item.answer}
                                            </p>
                                        </div>
                                    )}
                                </Card>
                            );
                        })}
                        {filtered.length === 0 && (
                            <Card>
                                <CardContent className="py-10 text-center text-ink/60">
                                    No questions match your search.
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    <div className="mt-10 rounded-lg bg-sage/30 p-8 text-center">
                        <h2 className="text-xl font-bold text-brand">
                            Still have questions?
                        </h2>
                        <p className="mx-auto mt-2 max-w-md text-sm text-ink/70">
                            Our team is here to help. Reach out and we'll get
                            back to you as soon as possible.
                        </p>
                        <div className="mt-4 flex flex-wrap justify-center gap-3">
                            <ButtonLink href="/contact" variant="primary">
                                Contact Us
                            </ButtonLink>
                            {isGuest && (
                                <ButtonLink href="/register" variant="outline">
                                    Become a Member
                                </ButtonLink>
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
