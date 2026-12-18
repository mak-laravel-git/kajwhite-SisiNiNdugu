import { router, usePage } from '@inertiajs/react';
import { Save, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { FaqFields, useFaqForm } from '@/components/admin/faq-form';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { ConfirmDialog } from '@/components/snn/modal';
import { AdminPage } from '@/components/snn/page';
import type { AdminFaq } from '@/lib/types';
import { destroy, index, update } from '@/routes/admin/faqs';

type Props = { faq: AdminFaq; categories: string[] };

export default function EditFaqPage() {
    const props = usePage<Props>().props;

    // Remount when the saved record changes, so the form starts from it.
    return <Editor key={JSON.stringify(props.faq)} {...props} />;
}

function Editor({ faq, categories }: Props) {
    const form = useFaqForm(faq);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.put(update.url(faq.id));
    };

    return (
        <AdminPage
            title="Edit FAQ"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'FAQs', href: index.url() },
                { label: 'Edit' },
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
                            <div className="flex justify-between gap-2 border-t border-sage/70 pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setConfirmDelete(true)}
                                    leftIcon={<Trash2 className="h-4 w-4" />}
                                >
                                    Remove
                                </Button>
                                <div className="flex gap-2">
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
                                        Save changes
                                    </Button>
                                </div>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
            <ConfirmDialog
                open={confirmDelete}
                onClose={() => setConfirmDelete(false)}
                onConfirm={() => router.delete(destroy.url(faq.id))}
                title="Remove this FAQ?"
                description="It disappears from the public FAQ page for good. Untick “Show on the public FAQ page” instead to only hide it."
                confirmLabel="Remove"
                danger
            />
        </AdminPage>
    );
}
