import { Mail, MessageCircle, Phone, Send, MapPin } from 'lucide-react';
import React, { useState } from 'react';
import { PublicLayout } from '@/components/public/public-layout';
import { Button } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { Input, Textarea } from '@/components/snn/input';
import { useToast } from '@/components/snn/toast';
import { useStore } from '@/lib/store';
import { generateId } from '@/lib/utils';

export default function ContactPage() {
    const { dispatch } = useStore();
    const toast = useToast();
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState({
        name: '',
        email: '',
        phone: '',
        subject: '',
        message: '',
    });
    const [errors, setErrors] = useState<Record<string, string>>({});

    const validate = () => {
        const e: Record<string, string> = {};

        if (!form.name.trim()) {
            e.name = 'Name is required';
        }

        if (!form.email.trim()) {
            e.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
            e.email = 'Please enter a valid email';
        }

        if (!form.subject.trim()) {
            e.subject = 'Subject is required';
        }

        if (!form.message.trim()) {
            e.message = 'Message is required';
        }

        setErrors(e);

        return Object.keys(e).length === 0;
    };

    const handleSubmit = (ev: React.FormEvent) => {
        ev.preventDefault();

        if (!validate()) {
            return;
        }

        setSubmitting(true);
        // Simulate submission
        setTimeout(() => {
            dispatch({
                type: 'ADD_CONTACT_MESSAGE',
                message: {
                    id: generateId('cm'),
                    ...form,
                    submittedAt: new Date().toISOString(),
                    read: false,
                    adminReply: null,
                },
            });
            toast.success(
                'Message sent',
                'Thank you for contacting us. We will respond within 48 hours.',
            );
            setForm({
                name: '',
                email: '',
                phone: '',
                subject: '',
                message: '',
            });
            setSubmitting(false);
        }, 600);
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
                            <Card className="bg-sage/40">
                                <CardContent>
                                    <Phone className="mb-2 h-5 w-5 text-gold" />
                                    <p className="text-xs text-ink/70">
                                        This is a prototype contact form.
                                        Submissions are simulated and not
                                        delivered to a real inbox.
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
                                    <form
                                        onSubmit={handleSubmit}
                                        className="space-y-4"
                                    >
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <Input
                                                label="Name"
                                                required
                                                value={form.name}
                                                onChange={(e) =>
                                                    setForm({
                                                        ...form,
                                                        name: e.target.value,
                                                    })
                                                }
                                                error={errors.name}
                                            />
                                            <Input
                                                label="Email"
                                                type="email"
                                                required
                                                value={form.email}
                                                onChange={(e) =>
                                                    setForm({
                                                        ...form,
                                                        email: e.target.value,
                                                    })
                                                }
                                                error={errors.email}
                                            />
                                        </div>
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <Input
                                                label="Phone (optional)"
                                                value={form.phone}
                                                onChange={(e) =>
                                                    setForm({
                                                        ...form,
                                                        phone: e.target.value,
                                                    })
                                                }
                                            />
                                            <Input
                                                label="Subject"
                                                required
                                                value={form.subject}
                                                onChange={(e) =>
                                                    setForm({
                                                        ...form,
                                                        subject: e.target.value,
                                                    })
                                                }
                                                error={errors.subject}
                                            />
                                        </div>
                                        <Textarea
                                            label="Message"
                                            required
                                            rows={5}
                                            value={form.message}
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    message: e.target.value,
                                                })
                                            }
                                            error={errors.message}
                                        />
                                        <div className="flex justify-end">
                                            <Button
                                                type="submit"
                                                disabled={submitting}
                                                leftIcon={
                                                    <Send className="h-4 w-4" />
                                                }
                                            >
                                                {submitting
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
