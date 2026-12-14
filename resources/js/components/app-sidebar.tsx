import { Link, usePage } from '@inertiajs/react';
import {
    BookOpen,
    FolderGit2,
    LayoutGrid,
    Palette,
    Shield,
    ShieldCheck,
    Upload,
    User,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
import { NavUser } from '@/components/nav-user';
import { SidebarNav } from '@/components/navigation';
import type { NavNode } from '@/components/navigation';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { adminNav } from '@/navigation/admin-nav';
import { memberNavForAccess } from '@/navigation/member-nav';
import { dashboard } from '@/routes';
import adminUsers from '@/routes/admin/users';
import { index as fileUploadDemo } from '@/routes/file-upload-demo';
import type { NavItem } from '@/types';
import { PERMISSIONS } from '@/types/permissions';

// Navigation tree — supports nesting to any depth, per-item permission gates,
// badges, disabled/external links. Groups expand inline (or as a flyout when
// the sidebar is collapsed to icons).
const activeRow =
    'data-[active=true]:bg-white/15 data-[active=true]:font-semibold data-[active=true]:text-white data-[active=true]:shadow-[inset_3px_0_0_var(--color-gold)] data-[active=true]:hover:bg-white/20 data-[active=true]:[&>svg]:text-gold-light';
const navClassNames = { row: activeRow };

const administrationNav: NavNode[] = [
    {
        title: 'Administration',
        href: adminUsers.index(),
        icon: ShieldCheck,
        permissions: [PERMISSIONS.USERS.INDEX],
    },
];

const mainNav: NavNode[] = [
    {
        title: 'Dashboard',
        href: dashboard(),
        icon: LayoutGrid,
        permissions: [PERMISSIONS.DASHBOARD.VIEW],
    },
    {
        title: 'File Upload Demo',
        href: fileUploadDemo(),
        icon: Upload,
        permissions: [PERMISSIONS.FILE_UPLOAD.INDEX],
    },
    ...administrationNav,
];

// Accounts without a portal still need their own account pages.
const accountNav: NavNode[] = [
    { title: 'Profile', href: '/settings/profile', icon: User },
    { title: 'Security', href: '/settings/security', icon: Shield },
    { title: 'Appearance', href: '/settings/appearance', icon: Palette },
];

const footerNavItems: NavItem[] = [
    {
        title: 'Repository',
        href: 'https://github.com/laravel/react-starter-kit',
        icon: FolderGit2,
    },
    {
        title: 'Documentation',
        href: 'https://laravel.com/docs/starter-kits#react',
        icon: BookOpen,
    },
];

export function AppSidebar() {
    const { portal, isApprovedMember } = usePage<{
        portal?: 'admin' | 'member' | null;
        isApprovedMember?: boolean;
    }>().props;
    const groups =
        portal === 'admin'
            ? adminNav
            : portal === 'member'
              ? memberNavForAccess(Boolean(isApprovedMember))
              : null;
    const home =
        portal === 'admin'
            ? '/admin/dashboard'
            : portal === 'member'
              ? '/member/dashboard'
              : dashboard();

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={home} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {groups ? (
                    <>
                        {groups.map((group) => (
                            <SidebarNav
                                classNames={navClassNames}
                                key={group.label}
                                items={group.items}
                                label={group.label}
                            />
                        ))}
                        {portal === 'admin' && (
                            <SidebarNav
                                items={administrationNav}
                                classNames={navClassNames}
                            />
                        )}
                    </>
                ) : (
                    <>
                        <SidebarNav
                            items={mainNav}
                            label="Platform"
                            classNames={navClassNames}
                        />
                        <SidebarNav
                            items={accountNav}
                            label="Account"
                            classNames={navClassNames}
                        />
                    </>
                )}
            </SidebarContent>

            <SidebarFooter>
                {!groups && (
                    <NavFooter items={footerNavItems} className="mt-auto" />
                )}
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
