import { Save, Plus, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useStore } from '@/lib/store';

export default function LegalContentPage() {
    const { data, dispatch } = useStore();
    const toast = useToast();
    const [faqItems, setFaqItems] = useState(data.websiteContent.faqItems);

    const handleSave = () => {
        dispatch({
            type: 'UPDATE_WEBSITE_CONTENT',
            content: { ...data.websiteContent, faqItems },
        });
        toast.success(
            'FAQ content updated',
            'Changes are now live on the FAQ page.',
        );
    };

    const addItem = () =>
        setFaqItems([
            ...faqItems,
            { question: '', answer: '', category: 'Membership' },
        ]);
    const removeItem = (i: number) =>
        setFaqItems(faqItems.filter((_, idx) => idx !== i));
    const updateItem = (i: number, field: string, value: string) =>
        setFaqItems(
            faqItems.map((item, idx) =>
                idx === i ? { ...item, [field]: value } : item,
            ),
        );

    return (
        <AdminPage
            title="Legal & FAQ Content"
            description="Edit FAQ items (Privacy Policy and Terms are static)"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Website Content', href: '/admin/website-content' },
                { label: 'Legal' },
            ]}
        >
            <Card className="mb-4 bg-sage/40">
                <CardContent>
                    <p className="text-xs text-ink/70">
                        Privacy Policy and Terms &amp; Conditions content is
                        managed directly in the page files. FAQ items can be
                        edited below and will appear on the public FAQ page.
                    </p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>FAQ Items ({faqItems.length})</CardTitle>
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={addItem}
                        leftIcon={<Plus className="h-4 w-4" />}
                    >
                        Add FAQ
                    </Button>
                </CardHeader>
                <CardContent className="space-y-3">
                    {faqItems.map((item, i) => (
                        <div
                            key={i}
                            className="space-y-2 rounded-md border border-sage/70 p-3"
                        >
                            <div className="flex items-start gap-2">
                                <Select
                                    value={item.category}
                                    onChange={(e) =>
                                        updateItem(
                                            i,
                                            'category',
                                            e.target.value,
                                        )
                                    }
                                    className="w-40"
                                >
                                    <option>Membership</option>
                                    <option>Contributions</option>
                                    <option>Payments</option>
                                    <option>Bereavement Support</option>
                                </Select>
                                <Input
                                    placeholder="Question"
                                    value={item.question}
                                    onChange={(e) =>
                                        updateItem(
                                            i,
                                            'question',
                                            e.target.value,
                                        )
                                    }
                                    className="flex-1"
                                />
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => removeItem(i)}
                                    className="text-error"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                            <Input
                                placeholder="Answer"
                                value={item.answer}
                                onChange={(e) =>
                                    updateItem(i, 'answer', e.target.value)
                                }
                            />
                        </div>
                    ))}
                    <div className="flex justify-end border-t border-sage/70 pt-4">
                        <Button
                            onClick={handleSave}
                            leftIcon={<Save className="h-4 w-4" />}
                        >
                            Save All FAQ Items
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </AdminPage>
    );
}
