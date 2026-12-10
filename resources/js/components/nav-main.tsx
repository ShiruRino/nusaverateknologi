import { Link } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { toUrl } from '@/lib/utils';
import type { NavGroup } from '@/types';

export function NavMain({ groups }: { groups: NavGroup[] }) {
    const { currentUrl, isCurrentUrl } = useCurrentUrl();

    return (
        <>
            {groups.map((group) => (
                <SidebarGroup key={group.label} className="px-2.5 py-1.5">
                    <SidebarGroupLabel className="px-2.5 text-[11px] font-semibold tracking-wider text-muted-foreground/80 uppercase">
                        {group.label}
                    </SidebarGroupLabel>
                    <SidebarMenu className="gap-1">
                        {group.items.map((item) => {
                            const itemPath =
                                toUrl(item.href)
                                    .split('?')[0]
                                    .replace(/\/+$/, '') || '/';
                            const active = !item.external
                                ? isCurrentUrl(item.href) ||
                                  (itemPath !== '/' &&
                                      currentUrl.startsWith(`${itemPath}/`))
                                : false;

                            return (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={active}
                                        tooltip={{ children: item.title }}
                                        className="h-10 rounded-xl px-3 text-[13.5px] font-medium text-sidebar-foreground transition-all group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[active=true]:bg-sidebar-primary data-[active=true]:font-semibold data-[active=true]:text-sidebar-primary-foreground data-[active=true]:shadow-xs"
                                    >
                                        {item.external ? (
                                            <a
                                                href={toUrl(item.href)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                {item.icon && (
                                                    <item.icon className="size-[18px] shrink-0" />
                                                )}
                                                <span className="truncate">
                                                    {item.title}
                                                </span>
                                                <ArrowUpRight className="ml-auto size-3.5 shrink-0 opacity-60 group-data-[collapsible=icon]:hidden" />
                                            </a>
                                        ) : (
                                            <Link href={item.href} prefetch>
                                                {item.icon && (
                                                    <item.icon className="size-[18px] shrink-0" />
                                                )}
                                                <span className="truncate">
                                                    {item.title}
                                                </span>
                                            </Link>
                                        )}
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </SidebarGroup>
            ))}
        </>
    );
}
