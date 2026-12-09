import { Link, usePage } from '@inertiajs/react';
import {
    BookOpen,
    FolderGit2,
    KeyRound,
    LayoutGrid,
    LockKeyhole,
    Settings,
    Shield,
    ShieldCheck,
    Upload,
    User,
    Users,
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
import { memberNav } from '@/navigation/member-nav';
import { dashboard } from '@/routes';
import adminPermissions from '@/routes/admin/permissions';
import adminRoles from '@/routes/admin/roles';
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
    {
        title: 'Access Control',
        icon: ShieldCheck,
        permissions: [
            PERMISSIONS.USERS.INDEX,
            PERMISSIONS.ROLES.INDEX,
            PERMISSIONS.PERMISSIONS.INDEX,
        ],
        items: [
            {
                title: 'Users',
                href: adminUsers.index(),
                icon: Users,
                permissions: [PERMISSIONS.USERS.INDEX],
            },
            {
                title: 'Roles',
                href: adminRoles.index(),
                icon: Shield,
                permissions: [PERMISSIONS.ROLES.INDEX],
            },
            {
                title: 'Permissions',
                href: adminPermissions.index(),
                icon: KeyRound,
                permissions: [PERMISSIONS.PERMISSIONS.INDEX],
            },
            {
                title: 'Settings',
                icon: Settings,
                permissions: [PERMISSIONS.SETTINGS.INDEX],
                classNames: {
                    icon: 'size-5',
                },
                items: [
                    {
                        title: 'Profile',
                        href: '#',
                        icon: User,
                        permissions: [PERMISSIONS.SETTINGS.INDEX],
                    },
                    {
                        title: 'Security',
                        icon: Shield,
                        permissions: [PERMISSIONS.SETTINGS.INDEX],
                        items: [
                            {
                                title: 'Password',
                                href: '#',
                                icon: LockKeyhole,
                                permissions: [PERMISSIONS.SETTINGS.INDEX],
                            },
                        ],
                    },
                ],
            },
        ],
    },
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
    const { portal } = usePage<{ portal?: 'admin' | 'member' | null }>().props;
    const groups =
        portal === 'admin' ? adminNav : portal === 'member' ? memberNav : null;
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
                                items={mainNav.slice(2)}
                                label="Access Control"
                            />
                        )}
                    </>
                ) : (
                    <SidebarNav
                        items={mainNav}
                        label="Platform"
                        classNames={navClassNames}
                    />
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
