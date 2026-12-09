import { Clock, CheckCircle2 } from 'lucide-react';
import React from 'react';
import { StatusBadge } from '@/components/snn/badge';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { MemberPage } from '@/components/snn/page';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import {
    formatDate,
    membershipStatusLabel,
    joiningFeeStatusLabel,
    daysUntil,
} from '@/lib/utils';

export default function MembershipPage() {
    const { user } = useAuth();
    const { data } = useStore();
    const member = user?.memberId
        ? data.members.find((m) => m.id === user.memberId)
        : null;

    if (!member) {
        return null;
    }

    const joiningFee = data.joiningFees.find(
        (j) => j.id === member.joiningFeeId,
    );
    const probationDays =
        member.probationStartDate && member.probationEndDate
            ? Math.max(
                  1,
                  daysUntil(member.probationEndDate, member.probationStartDate),
              )
            : 90;
    const probationCompleted = member.probationStartDate
        ? Math.max(
              0,
              Math.min(
                  probationDays,
                  daysUntil(
                      new Date().toISOString(),
                      member.probationStartDate,
                  ),
              ),
          )
        : 0;
    const probationPct = Math.round((probationCompleted / probationDays) * 100);

    return (
        <MemberPage
            title="Membership Status"
            description="Your current membership information and progress"
        >
            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Membership Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-ink/60">Member Name</span>
                            <span className="font-medium">
                                {member.fullName}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">
                                Membership Number
                            </span>
                            <span className="font-medium">
                                {member.membershipNumber ?? 'Not yet assigned'}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Status</span>
                            <StatusBadge
                                status={member.status}
                                labelMap={membershipStatusLabel}
                            />
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Applied</span>
                            <span className="font-medium">
                                {formatDate(member.appliedAt)}
                            </span>
                        </div>
                        {member.approvedAt && (
                            <div className="flex justify-between">
                                <span className="text-ink/60">Approved</span>
                                <span className="font-medium">
                                    {formatDate(member.approvedAt)}
                                </span>
                            </div>
                        )}
                        {member.removedAt && (
                            <div className="flex justify-between">
                                <span className="text-ink/60">Removed</span>
                                <span className="font-medium">
                                    {formatDate(member.removedAt)}
                                </span>
                            </div>
                        )}
                        {member.rejectionReason && (
                            <div className="border-t border-sage/70 pt-2">
                                <p className="mb-1 text-xs text-ink/60">
                                    Rejection reason:
                                </p>
                                <p className="text-sm text-ink">
                                    {member.rejectionReason}
                                </p>
                            </div>
                        )}
                        {member.removalReason && (
                            <div className="border-t border-sage/70 pt-2">
                                <p className="mb-1 text-xs text-ink/60">
                                    Removal reason:
                                </p>
                                <p className="text-sm text-ink">
                                    {member.removalReason}
                                </p>
                            </div>
                        )}
                        {member.reapplicationEligibleAt && (
                            <div className="border-t border-sage/70 pt-2">
                                <p className="text-xs text-ink/60">
                                    Eligible to reapply on:
                                </p>
                                <p className="text-sm font-medium text-brand">
                                    {formatDate(member.reapplicationEligibleAt)}
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Joining Fee</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        {joiningFee ? (
                            <>
                                <div className="flex justify-between">
                                    <span className="text-ink/60">Amount</span>
                                    <span className="font-medium">
                                        ${joiningFee.amount}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-ink/60">Status</span>
                                    <StatusBadge
                                        status={joiningFee.status}
                                        labelMap={joiningFeeStatusLabel}
                                    />
                                </div>
                                {joiningFee.paymentReference && (
                                    <div className="flex justify-between">
                                        <span className="text-ink/60">
                                            Reference
                                        </span>
                                        <span className="font-medium">
                                            {joiningFee.paymentReference}
                                        </span>
                                    </div>
                                )}
                                {joiningFee.verifiedAt && (
                                    <div className="flex justify-between">
                                        <span className="text-ink/60">
                                            Verified
                                        </span>
                                        <span className="font-medium">
                                            {formatDate(joiningFee.verifiedAt)}
                                        </span>
                                    </div>
                                )}
                            </>
                        ) : (
                            <p className="text-ink/60">
                                No joining fee record.
                            </p>
                        )}
                    </CardContent>
                </Card>

                {member.status === 'probationary' && (
                    <Card className="border-l-4 border-l-info lg:col-span-2">
                        <CardContent>
                            <div className="flex items-start gap-3">
                                <Clock className="mt-0.5 h-5 w-5 flex-shrink-0 text-info" />
                                <div className="flex-1">
                                    <h3 className="font-semibold text-brand">
                                        Probationary Period
                                    </h3>
                                    <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                                        <div>
                                            <p className="text-xs text-ink/50">
                                                Start Date
                                            </p>
                                            <p className="font-medium">
                                                {formatDate(
                                                    member.probationStartDate,
                                                )}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-ink/50">
                                                End Date
                                            </p>
                                            <p className="font-medium">
                                                {formatDate(
                                                    member.probationEndDate,
                                                )}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-ink/50">
                                                Days Remaining
                                            </p>
                                            <p className="font-medium">
                                                {Math.max(
                                                    0,
                                                    daysUntil(
                                                        member.probationEndDate ??
                                                            new Date().toISOString(),
                                                    ),
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mt-3">
                                        <div className="mb-1 flex justify-between text-xs">
                                            <span>Progress</span>
                                            <span>{probationPct}%</span>
                                        </div>
                                        <div className="h-2 overflow-hidden rounded-full bg-sage">
                                            <div
                                                className="h-full rounded-full bg-info"
                                                style={{
                                                    width: `${probationPct}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )}

                <Card className="bg-sage/40 lg:col-span-2">
                    <CardContent>
                        <h3 className="mb-3 text-sm font-semibold text-brand">
                            Membership Eligibility Requirements
                        </h3>
                        <ul className="space-y-2 text-sm">
                            <li className="flex items-start gap-2">
                                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
                                <span>
                                    Submit application and pay $20 joining fee
                                </span>
                            </li>
                            <li className="flex items-start gap-2">
                                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
                                <span>Complete 90-day probationary period</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
                                <span>
                                    Make all required campaign contributions
                                    during probation
                                </span>
                            </li>
                            <li className="flex items-start gap-2">
                                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
                                <span>Avoid overdue contributions</span>
                            </li>
                        </ul>
                    </CardContent>
                </Card>
            </div>
        </MemberPage>
    );
}
