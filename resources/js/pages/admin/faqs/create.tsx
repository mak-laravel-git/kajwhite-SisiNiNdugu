import { usePage } from '@inertiajs/react';
import { Save } from 'lucide-react';
import React from 'react';
import { FaqFields, useFaqForm } from '@/components/admin/faq-form';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import { index, store } from '@/routes/admin/faqs';

export default function CreateFaqPage() {
    const { categories } = usePage<{ categories: string[] }>().props;
    const form = useFaqForm();

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(store.url());
    };

    return (
        <AdminPage
            title="Add FAQ"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'FAQs', href: index.url() },
                { label: 'Add' },
            ]}
        >
            <div className="w-full">
                <Card>
                    <CardHeader>
                        <CardTitle>FAQ Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <FaqFields form={form} categories={categories} />
                            <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                                <ButtonLink
                                    href={index.url()}
                                    variant="outline"
                                >
                                    Cancel
                                </ButtonLink>
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                    leftIcon={<Save className="h-4 w-4" />}
                                >
                                    Save
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
