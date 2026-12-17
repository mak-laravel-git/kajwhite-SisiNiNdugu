import type { InertiaLinkProps } from '@inertiajs/react';
import { clsx } from 'clsx';
import type { ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Official Sisi Ni Ndugu logo (landscape 3:2, includes wordmark and tagline). */
export const LOGO_SRC = '/images/logo/logo.png';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function toUrl(url: NonNullable<InertiaLinkProps['href']>): string {
    return typeof url === 'string' ? url : url.url;
}

// ---- SNN formatters & status maps (prototype lib/utils) ----

// Date formatting
export function formatDate(
    iso: string | null | undefined,
    opts?: Intl.DateTimeFormatOptions,
): string {
    if (!iso) {
        return '—';
    }

    try {
        const d = new Date(iso);

        return d.toLocaleDateString(
            'en-US',
            opts ?? { year: 'numeric', month: 'short', day: 'numeric' },
        );
    } catch {
        return '—';
    }
}

export function formatDateTime(iso: string | null): string {
    if (!iso) {
        return '—';
    }

    try {
        const d = new Date(iso);

        return (
            d.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
            }) +
            ' · ' +
            d.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
            })
        );
    } catch {
        return '—';
    }
}

export function formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(amount);
}

export function daysBetween(start: string, end: string): number {
    const s = new Date(start);
    const e = new Date(end);

    return Math.floor((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
}

export function daysUntil(
    date: string | null | undefined,
    from?: string,
): number {
    if (!date) {
        return 0;
    }

    const target = new Date(date);
    const ref = from ? new Date(from) : new Date();

    return Math.floor(
        (target.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24),
    );
}

export function addDays(date: string, days: number): string {
    const d = new Date(date);
    d.setDate(d.getDate() + days);

    return d.toISOString();
}

// Status label maps
export const membershipStatusLabel: Record<string, string> = {
    pending_approval: 'Pending Approval',
    approved: 'Approved',
    probationary: 'Probationary',
    eligible: 'Eligible',
    none: 'None',
    not_eligible: 'Not Eligible',
    suspended: 'Suspended',
    overdue_contribution: 'Overdue Contribution',
    removed: 'Removed',
    terminated: 'Terminated',
    rejected: 'Rejected',
};

export const joiningFeeStatusLabel: Record<string, string> = {
    unpaid: 'Unpaid',
    submitted: 'Submitted for Verification',
    submitted_for_verification: 'Submitted for Verification',
    verified: 'Paid',
    overdue: 'Overdue',
    rejected: 'Rejected',
    exempt: 'Exempt',
};

export const contributionStatusLabel: Record<string, string> = {
    unpaid: 'Unpaid',
    submitted: 'Submitted for Verification',
    submitted_for_verification: 'Submitted for Verification',
    paid: 'Paid',
    rejected: 'Rejected',
    overdue: 'Overdue',
};

export const claimStatusLabel: Record<string, string> = {
    draft: 'Draft',
    submitted: 'Submitted',
    under_review: 'Under Review',
    additional_info_required: 'Additional Info Required',
    approved: 'Approved',
    rejected: 'Rejected',
    campaign_created: 'Campaign Created',
};

export const distributionStatusLabel: Record<string, string> = {
    pending: 'Pending',
    ready_for_distribution: 'Ready for Distribution',
    distributed: 'Distributed',
    reconciled: 'Reconciled',
};

export const campaignStatusLabel: Record<string, string> = {
    draft: 'Draft',
    active: 'Active',
    completed: 'Completed',
    archived: 'Archived',
};

export const announcementStatusLabel: Record<string, string> = {
    draft: 'Draft',
    published: 'Published',
    archived: 'Archived',
};

export const testimonialStatusLabel: Record<string, string> = {
    pending_review: 'Pending Review',
    approved: 'Approved',
    rejected: 'Rejected',
    hidden: 'Hidden',
};

// Status badge color class
export function statusBadgeClass(status: string): string {
    const map: Record<string, string> = {
        // Membership
        pending_approval: 'bg-pending-soft text-pending',
        approved: 'bg-success-soft text-success',
        probationary: 'bg-info-soft text-info',
        eligible: 'bg-success-soft text-success',
        overdue_contribution: 'bg-overdue-soft text-overdue',
        removed: 'bg-error-soft text-error',
        terminated: 'bg-error-soft text-error',
        rejected: 'bg-error-soft text-error',
        // Joining fee / Contribution
        unpaid: 'bg-pending-soft text-pending',
        submitted_for_verification: 'bg-info-soft text-info',
        paid: 'bg-success-soft text-success',
        verified: 'bg-success-soft text-success',
        overdue: 'bg-overdue-soft text-overdue',
        exempt: 'bg-sage text-brand',
        // Claim
        draft: 'bg-sage text-brand',
        under_review: 'bg-info-soft text-info',
        additional_info_required: 'bg-warning-soft text-warning',
        campaign_created: 'bg-success-soft text-success',
        // Distribution
        pending: 'bg-pending-soft text-pending',
        ready_for_distribution: 'bg-info-soft text-info',
        distributed: 'bg-success-soft text-success',
        reconciled: 'bg-success-soft text-success',
        // Membership change request
        applied: 'bg-success-soft text-success',
        declined: 'bg-error-soft text-error',
        // Campaign
        active: 'bg-success-soft text-success',
        completed: 'bg-sage text-brand',
        archived: 'bg-sage text-brand',
        // Announcement
        published: 'bg-success-soft text-success',
        // Testimonial
        pending_review: 'bg-pending-soft text-pending',
        hidden: 'bg-sage text-brand',
    };

    return map[status] ?? 'bg-sage text-brand';
}

export function generateId(prefix: string = 'id'): string {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const contactMessageStatusLabel: Record<string, string> = {
    unread: 'Unread',
    read: 'Read',
    replied: 'Replied',
};

/** The existing badge colour each contact message status borrows. */
export const contactMessageStatusStyle: Record<string, string> = {
    unread: 'pending_approval',
    read: 'archived',
    replied: 'approved',
};
