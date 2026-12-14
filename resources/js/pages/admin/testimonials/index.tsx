import { usePage } from '@inertiajs/react';
import { MessageSquare, Search } from 'lucide-react';
import React from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { useListFilters } from '@/hooks/use-list-filters';
import type { PageMeta } from '@/lib/types';
import { formatDate, testimonialStatusLabel } from '@/lib/utils';
import { show } from '@/routes/admin/testimonials';

type Props = {
    items: {
        id: string;
        content: string;
        status: string;
        authorName: string;
        submittedAt: string | null;
    }[];
    pagination: PageMeta;
    filters: { search: string; status: string };
};

export default function AdminTestimonialsPage() {
    const { items, pagination, filters } = usePage<Props>().props;
    const list = useListFilters('/admin/testimonials', filters);

    return (
        <AdminPage
            title="Testimonials"
            description="Moderate member testimonials"
        >
            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search testimonials..."
                            value={list.values.search}
                            onChange={(e) =>
                                list.update('search', e.target.value, true)
                            }
                            className="pl-10"
                        />
                    </div>
                    <Select
                        value={list.values.status}
                        onChange={(e) => list.update('status', e.target.value)}
                        className="sm:w-48"
                    >
                        <option value="all">All Statuses</option>
                        {Object.entries(testimonialStatusLabel).map(
                            ([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ),
                        )}
                    </Select>
                </CardContent>
            </Card>

            {items.length === 0 ? (
                <Card>
                    <EmptyState
                        icon={<MessageSquare className="h-6 w-6" />}
                        title="No testimonials"
                        description="Testimonials submitted by members will appear here."
                    />
                </Card>
            ) : (
                <>
                    <div className="space-y-3">
                        {items.map((t) => (
                            <Card key={t.id}>
                                <CardContent>
                                    <div className="mb-2 flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-2">
                                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sage text-sm font-semibold text-brand">
                                                {t.authorName.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="text-sm font-semibold text-brand">
                                                    {t.authorName}
                                                </p>
                                                <p className="text-xs text-ink/50">
                                                    {formatDate(t.submittedAt)}
                                                </p>
                                            </div>
                                        </div>
                                        <StatusBadge
                                            status={t.status}
                                            labelMap={testimonialStatusLabel}
                                        />
                                    </div>
                                    <p className="mb-3 line-clamp-3 text-sm text-ink/80 italic">
                                        "{t.content}"
                                    </p>
                                    <div className="flex justify-end">
                                        <ButtonLink
                                            href={show.url(Number(t.id))}
                                            size="sm"
                                            variant="outline"
                                        >
                                            Review
                                        </ButtonLink>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                    <Pagination
                        currentPage={pagination.currentPage}
                        totalPages={pagination.lastPage}
                        onPageChange={list.goToPage}
                        totalItems={pagination.total}
                        pageSize={pagination.perPage}
                    />
                </>
            )}
        </AdminPage>
    );
}
