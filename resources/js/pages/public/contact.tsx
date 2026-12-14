import { useForm } from '@inertiajs/react';
import { CheckCircle2, Mail, MessageCircle, Send, MapPin } from 'lucide-react';
import React, { useState } from 'react';
import { PublicLayout } from '@/components/public/public-layout';
import { Button } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { Input, Textarea } from '@/components/snn/input';
import { store } from '@/routes/public/contact';

export default function ContactPage() {
    const form = useForm({
        name: '',
        email: '',
        phone: '',
        subject: '',
        message: '',
        website: '',
    });
    const [sent, setSent] = useState(false);
    const { errors } = form;

    const handleSubmit = (ev: React.FormEvent) => {
        ev.preventDefault();
        form.post(store.url(), {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                setSent(true);
            },
        });
    };

    return (
        <PublicLayout>
            <section className="bg-brand py-12 text-white md:py-16">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <p className="text-sm font-semibold tracking-wider text-gold uppercase">
                        Contact Us
                    </p>
                    <h1 className="mt-2 text-3xl font-bold md:text-4xl">
                        Get in touch
                    </h1>
                    <p className="mt-2 max-w-2xl text-ivory/80">
                        Have questions about membership, contributions, or how
                        SNN supports our community? We're here to help.
                    </p>
                </div>
            </section>

            <section className="bg-ivory py-10">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="grid gap-6 lg:grid-cols-3">
                        {/* Contact info */}
                        <div className="space-y-4">
                            <Card>
                                <CardContent>
                                    <Mail className="mb-2 h-6 w-6 text-gold" />
                                    <h3 className="font-semibold text-brand">
                                        Email
                                    </h3>
                                    <a
                                        href="mailto:ssnindugu@gmail.com"
                                        className="text-sm break-all text-ink/70 hover:text-brand"
                                    >
                                        ssnindugu@gmail.com
                                    </a>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardContent>
                                    <MessageCircle className="mb-2 h-6 w-6 text-gold" />
                                    <h3 className="font-semibold text-brand">
                                        WhatsApp
                                    </h3>
                                    <a
                                        href="https://wa.me/13012817158"
                                        className="block text-sm text-ink/70 hover:text-brand"
                                    >
                                        +1 301-281-7158
                                    </a>
                                    <a
                                        href="https://wa.me/12407959070"
                                        className="block text-sm text-ink/70 hover:text-brand"
                                    >
                                        +1 240-795-9070
                                    </a>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardContent>
                                    <MapPin className="mb-2 h-6 w-6 text-gold" />
                                    <h3 className="font-semibold text-brand">
                                        Service Area
                                    </h3>
                                    <p className="text-sm text-ink/70">
                                        Washington DC · Maryland · Virginia
                                    </p>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Form */}
                        <div className="lg:col-span-2">
                            <Card>
                                <CardContent>
                                    <h2 className="mb-4 text-lg font-semibold text-brand">
                                        Send us a message
                                    </h2>
                                    {sent && (
                                        <div
                                            role="status"
                                            className="mb-4 flex items-start gap-2 rounded-md bg-success-soft p-3 text-sm text-success"
                                        >
                                            <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
                                            <p>
                                                Thank you. Your message has been
                                                received and our team will get
                                                back to you by email.
                                            </p>
                                        </div>
                                    )}
                                    <form
                                        onSubmit={handleSubmit}
                                        className="space-y-4"
                                    >
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <Input
                                                label="Name"
                                                required
                                                maxLength={100}
                                                value={form.data.name}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'name',
                                                        e.target.value,
                                                    )
                                                }
                                                error={errors.name}
                                            />
                                            <Input
                                                label="Email"
                                                type="email"
                                                required
                                                maxLength={150}
                                                value={form.data.email}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'email',
                                                        e.target.value,
                                                    )
                                                }
                                                error={errors.email}
                                            />
                                        </div>
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <Input
                                                label="Phone (optional)"
                                                maxLength={30}
                                                value={form.data.phone}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'phone',
                                                        e.target.value,
                                                    )
                                                }
                                                error={errors.phone}
                                            />
                                            <Input
                                                label="Subject"
                                                required
                                                maxLength={150}
                                                value={form.data.subject}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'subject',
                                                        e.target.value,
                                                    )
                                                }
                                                error={errors.subject}
                                            />
                                        </div>
                                        <Textarea
                                            label="Message"
                                            required
                                            rows={5}
                                            maxLength={5000}
                                            value={form.data.message}
                                            onChange={(e) =>
                                                form.setData(
                                                    'message',
                                                    e.target.value,
                                                )
                                            }
                                            error={errors.message}
                                        />
                                        {/* Left empty by people; only bots fill it in. */}
                                        <input
                                            type="text"
                                            name="website"
                                            value={form.data.website}
                                            onChange={(e) =>
                                                form.setData(
                                                    'website',
                                                    e.target.value,
                                                )
                                            }
                                            tabIndex={-1}
                                            autoComplete="off"
                                            aria-hidden="true"
                                            className="hidden"
                                        />
                                        <div className="flex justify-end">
                                            <Button
                                                type="submit"
                                                disabled={form.processing}
                                                leftIcon={
                                                    <Send className="h-4 w-4" />
                                                }
                                            >
                                                {form.processing
                                                    ? 'Sending...'
                                                    : 'Send Message'}
                                            </Button>
                                        </div>
                                    </form>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
