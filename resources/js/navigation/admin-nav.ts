import {
    AlertCircle,
    BadgeCheck,
    BarChart3,
    Bell,
    Building2,
    CheckCircle2,
    DollarSign,
    FilePenLine,
    FileText,
    Gift,
    Globe,
    LayoutDashboard,
    Smartphone,
    Megaphone,
    MessageSquare,
    Receipt,
    Settings,
    UserPlus,
    HelpCircle,
    Users,
    Wallet,
} from 'lucide-react';
import type { NavNode } from '@/components/navigation';
import type { NavGroup } from './member-nav';

/** Admin portal navigation (SNN_MASTER_CONTEXT.md section 14). */
export const adminNav: NavGroup[] = [
    {
        label: 'Overview',
        items: [
            {
                title: 'Dashboard',
                href: '/admin/dashboard',
                icon: LayoutDashboard,
            },
            {
                title: 'Notifications',
                href: '/admin/notifications',
                icon: Bell,
            },
        ],
    },
    {
        label: 'Membership',
        items: [
            {
                title: 'Membership Applications',
                href: '/admin/applications',
                icon: UserPlus,
            },
            { title: 'Members', href: '/admin/members', icon: Users },
            {
                title: 'Change Requests',
                href: '/admin/change-requests',
                icon: FilePenLine,
            },
            {
                title: 'Membership Eligibility',
                href: '/admin/membership-eligibility',
                icon: BadgeCheck,
            },
            {
                title: 'Membership Fees',
                href: '/admin/joining-fees',
                icon: DollarSign,
            },
        ],
    },
    {
        label: 'Campaigns & Money',
        items: [
            { title: 'Bereavement Claims', href: '/admin/claims', icon: Gift },
            { title: 'Campaigns', href: '/admin/campaigns', icon: Megaphone },
            {
                title: 'Contributions',
                href: '/admin/contributions',
                icon: Wallet,
            },
            {
                title: 'Payment Verification',
                href: '/admin/payment-verification',
                icon: CheckCircle2,
            },
            {
                title: 'Outstanding Contributions',
                href: '/admin/outstanding',
                icon: AlertCircle,
            },
            {
                title: 'Fund Distribution',
                href: '/admin/distributions',
                icon: DollarSign,
            },
            {
                title: 'Administrative Fees',
                href: '/admin/administrative-fees',
                icon: Receipt,
            },
            { title: 'Receipts', href: '/admin/receipts', icon: FileText },
        ],
    },
    {
        label: 'Content',
        items: [
            {
                title: 'Death Announcements',
                href: '/admin/announcements',
                icon: FileText,
            },
            {
                title: 'Testimonials',
                href: '/admin/testimonials',
                icon: MessageSquare,
            },
            {
                title: 'FAQs',
                href: '/admin/faqs',
                icon: HelpCircle,
            },
            {
                title: 'Team Members',
                href: '/admin/team-members',
                icon: Users,
            },
            // {
            //     title: 'Website Content',
            //     href: '/admin/website-content',
            //     icon: Globe,
            // },
            {
                title: 'Contact Messages',
                href: '/admin/contact-messages',
                icon: MessageSquare,
            },
        ],
    },
    {
        label: 'Insights',
        items: [
            { title: 'Reports', href: '/admin/reports', icon: BarChart3 },
            // {
            //     title: 'Email Notifications',
            //     href: '/admin/email-notifications',
            //     icon: Mail,
            // },
            {
                title: 'SMS History',
                href: '/admin/sms-logs',
                icon: Smartphone,
            },
        ],
    },
    {
        label: 'System',
        items: [
            { title: 'Settings', href: '/admin/settings', icon: Settings },
            {
                title: 'My Profile',
                href: '/settings/profile',
                icon: Building2,
                activePaths: ['/settings/security', '/settings/appearance'],
            },
        ],
    },
];

export type { NavNode };
