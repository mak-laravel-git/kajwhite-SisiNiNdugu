import { Search } from 'lucide-react';
import React, { useState, useMemo } from 'react';
import { CampaignCard } from '@/components/public/campaign-card';
import { PublicLayout } from '@/components/public/public-layout';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input, Select } from '@/components/snn/input';
import { Pagination } from '@/components/snn/pagination';
import { useStore } from '@/lib/store';

const PAGE_SIZE = 6;

export default function CampaignsPage() {
    const { data } = useStore();
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');
    const [page, setPage] = useState(1);

    // Only show public campaigns to public visitors
    const publicCampaigns = useMemo(
        () =>
            data.campaigns.filter(
                (c) => c.visibility === 'public' && c.status !== 'draft',
            ),
        [data.campaigns],
    );

    const filtered = useMemo(() => {
        return publicCampaigns.filter((c) => {
            if (status !== 'all' && c.status !== status) {
                return false;
            }

            if (
                search &&
                !c.title.toLowerCase().includes(search.toLowerCase()) &&
                !c.deceasedName.toLowerCase().includes(search.toLowerCase())
            ) {
                return false;
            }

            return true;
        });
    }, [publicCampaigns, search, status]);

    const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
    const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    return (
        <PublicLayout>
            <section className="bg-brand py-12 text-white md:py-16">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <p className="text-sm font-semibold tracking-wider text-gold uppercase">
                        Bereavement Campaigns
                    </p>
                    <h1 className="mt-2 text-3xl font-bold md:text-4xl">
                        Supporting our community
                    </h1>
                    <p className="mt-2 max-w-2xl text-ivory/80">
                        Active and completed bereavement campaigns. Members can
                        contribute to active campaigns through the member
                        portal.
                    </p>
                </div>
            </section>

            <section className="bg-ivory py-10">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <Card className="mb-6">
                        <CardContent className="flex flex-col gap-3 sm:flex-row">
                            <div className="relative flex-1">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                                <Input
                                    placeholder="Search by campaign title or name..."
                                    value={search}
                                    onChange={(e) => {
                                        setSearch(e.target.value);
                                        setPage(1);
                                    }}
                                    className="pl-10"
                                />
                            </div>
                            <Select
                                value={status}
                                onChange={(e) => {
                                    setStatus(e.target.value);
                                    setPage(1);
                                }}
                                className="sm:w-48"
                            >
                                <option value="all">All Statuses</option>
                                <option value="active">Active</option>
                                <option value="completed">Completed</option>
                                <option value="archived">Archived</option>
                            </Select>
                        </CardContent>
                    </Card>

                    {paged.length > 0 ? (
                        <>
                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                                {paged.map((c) => (
                                    <CampaignCard key={c.id} campaign={c} />
                                ))}
                            </div>
                            <Pagination
                                currentPage={page}
                                totalPages={totalPages}
                                onPageChange={setPage}
                                totalItems={filtered.length}
                                pageSize={PAGE_SIZE}
                            />
                        </>
                    ) : (
                        <Card>
                            <EmptyState
                                title="No campaigns found"
                                description="Try adjusting your search or filters to see more campaigns."
                            />
                        </Card>
                    )}
                </div>
            </section>
        </PublicLayout>
    );
}
