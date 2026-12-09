import { AlertCircle, ArrowRight } from 'lucide-react';
import React, { useMemo } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import Link from '@/components/snn/link';
import { MemberPage } from '@/components/snn/page';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import {
    formatDate,
    formatCurrency,
    contributionStatusLabel,
    daysUntil,
} from '@/lib/utils';

export default function OutstandingPage() {
    const { user } = useAuth();
    const { data } = useStore();
    const member = user?.memberId
        ? data.members.find((m) => m.id === user.memberId)
        : null;

    const outstanding = useMemo(() => {
        if (!member) {
            return [];
        }

        return data.contributions
            .filter(
                (c) =>
                    c.memberId === member.id &&
                    [
                        'unpaid',
                        'overdue',
                        'submitted_for_verification',
                        'rejected',
                    ].includes(c.status),
            )
            .map((c) => ({
                ...c,
                campaign: data.campaigns.find((cp) => cp.id === c.campaignId),
            }))
            .sort((a, b) =>
                (a.campaign?.deadline ?? '').localeCompare(
                    b.campaign?.deadline ?? '',
                ),
            );
    }, [data.contributions, data.campaigns, member]);

    if (!member) {
        return null;
    }

    return (
        <MemberPage
            title="Outstanding Contributions"
            description="Contributions requiring your attention"
        >
            {outstanding.length > 0 ? (
                <div className="space-y-3">
                    {outstanding.map((c) => {
                        const daysLeft = c.campaign
                            ? daysUntil(c.campaign.deadline)
                            : 0;

                        return (
                            <Card
                                key={c.id}
                                className={
                                    c.status === 'overdue'
                                        ? 'border-l-4 border-l-error'
                                        : 'border-l-4 border-l-warning'
                                }
                            >
                                <CardContent className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                    <div className="min-w-0 flex-1">
                                        <div className="mb-1 flex items-center gap-2">
                                            <StatusBadge
                                                status={c.status}
                                                labelMap={
                                                    contributionStatusLabel
                                                }
                                            />
                                            {c.campaign && (
                                                <Link
                                                    href={`/member/campaigns/${c.campaignId}`}
                                                    className="truncate text-sm font-semibold text-brand hover:underline"
                                                >
                                                    {c.campaign.title}
                                                </Link>
                                            )}
                                        </div>
                                        <div className="flex flex-wrap items-center gap-3 text-xs text-ink/60">
                                            <span>
                                                Required:{' '}
                                                <strong className="text-ink">
                                                    {formatCurrency(
                                                        c.requiredAmount,
                                                    )}
                                                </strong>
                                            </span>
                                            {c.campaign && (
                                                <span>
                                                    Deadline:{' '}
                                                    <strong className="text-ink">
                                                        {formatDate(
                                                            c.campaign.deadline,
                                                        )}
                                                    </strong>
                                                </span>
                                            )}
                                            <span
                                                className={
                                                    daysLeft < 0
                                                        ? 'font-medium text-error'
                                                        : daysLeft < 3
                                                          ? 'font-medium text-warning'
                                                          : ''
                                                }
                                            >
                                                {daysLeft > 0
                                                    ? `${daysLeft} days remaining`
                                                    : 'OVERDUE'}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex-shrink-0">
                                        {c.status ===
                                        'submitted_for_verification' ? (
                                            <span className="px-3 py-2 text-xs text-info">
                                                Pending verification
                                            </span>
                                        ) : (
                                            <ButtonLink
                                                href={`/member/campaigns/${c.campaignId}`}
                                                size="sm"
                                                rightIcon={
                                                    <ArrowRight className="h-3.5 w-3.5" />
                                                }
                                            >
                                                Submit Payment
                                            </ButtonLink>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            ) : (
                <Card>
                    <EmptyState
                        icon={<AlertCircle className="h-6 w-6" />}
                        title="No outstanding contributions"
                        description="You are all caught up. There are no contributions requiring your attention at this time."
                    />
                </Card>
            )}
        </MemberPage>
    );
}
