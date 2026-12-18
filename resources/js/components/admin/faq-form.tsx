import { useForm } from '@inertiajs/react';
import type { InertiaFormProps } from '@inertiajs/react';
import React from 'react';
import { Input, Textarea } from '@/components/snn/input';
import type { AdminFaq } from '@/lib/types';

type FaqFormData = {
    category: string;
    question: string;
    answer: string;
    sortOrder: string;
    isPublished: boolean;
};

export function useFaqForm(faq?: AdminFaq) {
    return useForm<FaqFormData>({
        category: faq?.category ?? '',
        question: faq?.question ?? '',
        answer: faq?.answer ?? '',
        sortOrder: String(faq?.sortOrder ?? 0),
        isPublished: faq?.isPublished ?? true,
    });
}

export function FaqFields({
    form,
    categories,
}: {
    form: InertiaFormProps<FaqFormData>;
    categories: string[];
}) {
    const { data, errors, setData } = form;

    return (
        <>
            <div className="grid gap-4 sm:grid-cols-2">
                <div>
                    <Input
                        label="Category"
                        required
                        maxLength={100}
                        list="faq-categories"
                        value={data.category}
                        onChange={(e) => setData('category', e.target.value)}
                        error={errors.category}
                        hint="Pick an existing category or type a new one."
                    />
                    <datalist id="faq-categories">
                        {categories.map((c) => (
                            <option key={c} value={c} />
                        ))}
                    </datalist>
                </div>
                <Input
                    label="Display order"
                    type="number"
                    min={0}
                    max={9999}
                    value={data.sortOrder}
                    onChange={(e) => setData('sortOrder', e.target.value)}
                    error={errors.sortOrder}
                    hint="Smaller numbers show first."
                />
            </div>
            <Input
                label="Question"
                required
                maxLength={500}
                value={data.question}
                onChange={(e) => setData('question', e.target.value)}
                error={errors.question}
            />
            <Textarea
                label="Answer"
                required
                rows={6}
                maxLength={5000}
                value={data.answer}
                onChange={(e) => setData('answer', e.target.value)}
                error={errors.answer}
            />
            <label className="flex items-center gap-2 text-sm text-ink/80">
                <input
                    type="checkbox"
                    checked={data.isPublished}
                    onChange={(e) => setData('isPublished', e.target.checked)}
                />
                Show on the public FAQ page
            </label>
        </>
    );
}
