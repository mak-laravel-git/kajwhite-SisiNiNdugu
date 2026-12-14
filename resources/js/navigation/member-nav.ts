import {
    AlertCircle,
    BadgeCheck,
    Bell,
    DollarSign,
    FilePenLine,
    FileText,
    Gift,
    HeartHandshake,
    LayoutDashboard,
    Megaphone,
    MessageSquare,
    Palette,
    Receipt,
    Shield,
    User,
    Users,
    Wallet,
} from 'lucide-react';
import type { NavNode } from '@/components/navigation';

export interface NavGroup {
    label: string;
    items: NavNode[];
}

/** Member portal navigation (SNN_MASTER_CONTEXT.md section 13). */
export const memberNav: NavGroup[] = [
    {
        label: 'Overview',
        items: [
            {
                title: 'Dashboard',
                href: '/member/dashboard',
                icon: LayoutDashboard,
            },
        ],
    },
    {
        label: 'My Membership',
        items: [
            { title: 'My Profile', href: '/member/profile', icon: User },
            {
                title: 'Family Information',
                href: '/member/family',
                icon: Users,
            },
            {
                title: 'Next of Kin',
                href: '/member/next-of-kin',
                icon: HeartHandshake,
            },
            {
                title: 'Change Requests',
                href: '/member/change-requests',
                icon: FilePenLine,
            },
            {
                title: 'Membership Status',
                href: '/member/membership',
                icon: BadgeCheck,
            },
            {
                title: 'Joining Fee',
                href: '/member/joining-fee',
                icon: DollarSign,
            },
        ],
    },
    {
        label: 'Contributions',
        items: [
            {
                title: 'Bereavement Campaigns',
                href: '/member/campaigns',
                icon: Megaphone,
            },
            {
                title: 'My Contributions',
                href: '/member/contributions',
                icon: Wallet,
            },
            {
                title: 'Outstanding Contributions',
                href: '/member/outstanding',
                icon: AlertCircle,
            },
            {
                title: 'Payment History',
                href: '/member/payment-history',
                icon: Receipt,
            },
            { title: 'Receipts', href: '/member/receipts', icon: FileText },
        ],
    },
    {
        label: 'Support',
        items: [
            { title: 'Bereavement Claims', href: '/member/claims', icon: Gift },
            {
                title: 'Fund Distribution',
                href: '/member/distributions',
                icon: DollarSign,
            },
        ],
    },
    {
        label: 'Community',
        items: [
            {
                title: 'Announcements',
                href: '/member/announcements',
                icon: Megaphone,
            },
            {
                title: 'Testimonials',
                href: '/member/testimonials',
                icon: MessageSquare,
            },
            {
                title: 'Notifications',
                href: '/member/notifications',
                icon: Bell,
            },
        ],
    },
    {
        label: 'Account',
        items: [
            { title: 'Security', href: '/settings/security', icon: Shield },
            {
                title: 'Appearance',
                href: '/settings/appearance',
                icon: Palette,
            },
        ],
    },
];

/** Paths pending/rejected applicants may open (mirrors server allowlist). */
const APPLICANT_PATH_PREFIXES = [
    '/member/dashboard',
    '/member/profile',
    '/member/family',
    '/member/next-of-kin',
    '/member/membership',
    '/member/joining-fee',
    '/member/change-requests',
    '/settings/security',
    '/settings/appearance',
    '/member/notifications',
];

function hrefAllowedForApplicant(href: string): boolean {
    const path = href.split('?')[0] ?? href;

    return APPLICANT_PATH_PREFIXES.some(
        (prefix) => path === prefix || path.startsWith(`${prefix}/`),
    );
}

/**
 * Full member nav for approved members; applicants only see
 * application/profile/account routes (no eligible benefits).
 */
export function memberNavForAccess(isApprovedMember: boolean): NavGroup[] {
    if (isApprovedMember) {
        return memberNav;
    }

    return memberNav
        .map((group) => ({
            ...group,
            items: group.items.filter((item) =>
                hrefAllowedForApplicant(String(item.href ?? '')),
            ),
        }))
        .filter((group) => group.items.length > 0);
}
