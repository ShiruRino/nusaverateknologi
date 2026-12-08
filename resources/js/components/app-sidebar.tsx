import { Link, router } from '@inertiajs/react';
import {
    Activity,
    Eye,
    FileText,
    Globe,
    Image,
    LayoutDashboard,
    LogOut,
    Mail,
    SearchCheck,
    SlidersHorizontal,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
} from '@/components/ui/sidebar';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { useAdminI18n } from '@/lib/admin-i18n';
import { dashboard, home, logout } from '@/routes';
import { index as activityIndex } from '@/routes/admin/activity';
import { index as inquiriesIndex } from '@/routes/admin/inquiries';
import { index as mediaIndex } from '@/routes/admin/media';
import { index as pagesIndex } from '@/routes/admin/pages';
import { index as previewIndex } from '@/routes/admin/preview';
import { index as seoIndex } from '@/routes/admin/seo';
import { index as settingsIndex } from '@/routes/admin/settings';
import { index as usersIndex } from '@/routes/admin/users';
import type { NavGroup } from '@/types';

export function AppSidebar() {
    const cleanup = useMobileNavigation();
    const { t } = useAdminI18n();

    const navGroups: NavGroup[] = [
        {
            label: t('nav.group.workspace'),
            items: [
                {
                    title: t('nav.dashboard'),
                    href: dashboard(),
                    icon: LayoutDashboard,
                },
                {
                    title: t('nav.pages'),
                    href: pagesIndex(),
                    icon: FileText,
                },
                {
                    title: t('nav.media'),
                    href: mediaIndex(),
                    icon: Image,
                },
                {
                    title: t('nav.inquiries'),
                    href: inquiriesIndex(),
                    icon: Mail,
                },
                {
                    title: t('nav.preview'),
                    href: previewIndex(),
                    icon: Eye,
                },
            ],
        },
        {
            label: t('nav.group.management'),
            items: [
                {
                    title: t('nav.activity'),
                    href: activityIndex(),
                    icon: Activity,
                },
                {
                    title: t('nav.users'),
                    href: usersIndex(),
                    icon: Users,
                },
                {
                    title: t('nav.seo'),
                    href: seoIndex(),
                    icon: SearchCheck,
                },
            ],
        },
        {
            label: t('nav.group.system'),
            items: [
                {
                    title: t('nav.settings'),
                    href: settingsIndex(),
                    icon: SlidersHorizontal,
                },
                {
                    title: t('nav.viewPublicWebsite'),
                    href: home(),
                    icon: Globe,
                    external: true,
                },
            ],
        },
    ];

    const handleLogout = () => {
        cleanup();
        router.flushAll();
    };

    return (
        <Sidebar
            collapsible="icon"
            variant="sidebar"
            className="border-r border-sidebar-border/80 bg-sidebar"
        >
            <SidebarHeader className="h-16 justify-center border-b border-sidebar-border/70 px-3">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            size="lg"
                            asChild
                            tooltip={{ children: t('common.dashboardTooltip') }}
                            className="h-11 rounded-xl px-1.5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0! hover:bg-sidebar-accent/70"
                        >
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent className="gap-1 py-3">
                <NavMain groups={navGroups} />
            </SidebarContent>

            <SidebarFooter className="border-t border-sidebar-border/70 p-2.5">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            tooltip={{ children: t('nav.logout') }}
                            className="h-10 rounded-xl px-3 text-[13.5px] font-medium text-muted-foreground transition-colors group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 hover:bg-destructive/10 hover:text-destructive"
                        >
                            <Link
                                href={logout()}
                                method="post"
                                as="button"
                                onClick={handleLogout}
                            >
                                <LogOut className="size-[18px] shrink-0" />
                                <span>{t('nav.logout')}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>

            <SidebarRail />
        </Sidebar>
    );
}
