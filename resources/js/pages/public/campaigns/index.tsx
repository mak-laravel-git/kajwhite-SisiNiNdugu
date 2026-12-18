import { usePage } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { CampaignProgress } from '@/components/public/campaign-progress';
import { PublicLayout } from '@/components/public/public-layout';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input } from '@/components/snn/input';
import { Pagination } from '@/components/snn/pagination';
import { useListFilters } from '@/hooks/use-list-filters';
import type { PageMeta } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/utils';

type CampaignRow = {
    id: string;
    title: string;
    deceasedName: string;
    publicDescription: string;
    amountPerMemberCents: number;
    goalAmountCents: number | null;
    collectedCents: number;
    progressPercent: number;
    dueAt: string | null;
};

type Props = {
    items: CampaignRow[];
    pagination: PageMeta;
    filters: { search: string };
};

export default function PublicCampaignsPage() {
    const { items, pagination, filters } = usePage<Props>().props;
    const list = useListFilters('/campaigns', filters);

    return (
        <PublicLayout>
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                <h1 className="font-display text-3xl font-semibold text-brand">
                    Bereavement Campaigns
                </h1>
                <p className="mt-2 max-w-2xl text-ink/70">
                    Active community support campaigns. Members contribute
                    within the published deadline.
                </p>

                <Card className="mt-6 mb-6">
                    <CardContent className="relative">
                        <Search className="absolute top-1/2 left-6 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search campaigns..."
                            value={list.values.search}
                            onChange={(e) =>
                                list.update('search', e.target.value, true)
                            }
                            className="pl-10"
                        />
                    </CardContent>
                </Card>

                {items.length === 0 ? (
                    <Card>
                        <EmptyState title="No public campaigns right now" />
                    </Card>
                ) : (
                    <>
                        <div className="grid gap-4 md:grid-cols-2">
                            {items.map((c) => (
                                <Card key={c.id}>
                                    <CardContent className="space-y-3 py-5">
                                        <h2 className="text-lg font-semibold text-brand">
                                            {c.title}
                                        </h2>
                                        <p className="text-sm text-ink/60">
                                            In memory of {c.deceasedName}
                                        </p>
                                        <p className="line-clamp-3 text-sm text-ink/80">
                                            {c.publicDescription}
                                        </p>
                                        <CampaignProgress
                                            goalCents={c.goalAmountCents}
                                            collectedCents={c.collectedCents}
                                            percent={c.progressPercent}
                                        />
                                        <p className="text-xs text-ink/50">
                                            {formatCurrency(
                                                c.amountPerMemberCents / 100,
                                            )}{' '}
                                            · Due {formatDate(c.dueAt)}
                                        </p>
                                        <ButtonLink
                                            href={`/campaigns/${c.id}`}
                                            size="sm"
                                            variant="outline"
                                        >
                                            View details
                                        </ButtonLink>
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
            </div>
        </PublicLayout>
    );
}
