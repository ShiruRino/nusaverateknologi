import { usePage } from '@inertiajs/react';
import { ChevronDown, Moon, Sun } from 'lucide-react';
import { LanguageSwitcher } from '@/components/admin/language-switcher';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { UserMenuContent } from '@/components/user-menu-content';
import { useAppearance } from '@/hooks/use-appearance';
import { useInitials } from '@/hooks/use-initials';
import { useAdminI18n } from '@/lib/admin-i18n';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { auth } = usePage().props;
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const { t } = useAdminI18n();
    const getInitials = useInitials();

    const isDark = resolvedAppearance === 'dark';

    const handleToggleTheme = () => {
        updateAppearance(isDark ? 'light' : 'dark');
    };

    const themeToggleLabel = isDark
        ? t('common.switchToLight')
        : t('common.switchToDark');

    return (
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border/75 bg-card/85 px-4 backdrop-blur-md transition-[width,height] ease-linear md:px-6 dark:bg-card/80">
            <div className="flex min-w-0 items-center gap-2.5">
                <SidebarTrigger
                    className="-ml-1 size-9 rounded-xl border border-border/70 bg-background/70 text-foreground hover:bg-muted"
                    aria-label={t('common.toggleSidebar')}
                />
                <Separator
                    orientation="vertical"
                    className="hidden h-5 sm:block"
                />
                <div className="min-w-0 truncate">
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
                <LanguageSwitcher />

                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={handleToggleTheme}
                    className="size-9 rounded-full border border-border/70 bg-background/80 text-foreground hover:bg-muted"
                    aria-label={themeToggleLabel}
                    title={themeToggleLabel}
                    data-test="theme-toggle"
                >
                    {isDark ? (
                        <Sun className="size-4 text-brand-primary" />
                    ) : (
                        <Moon className="size-4 text-brand-secondary" />
                    )}
                </Button>

                {auth?.user ? (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                type="button"
                                variant="ghost"
                                className="h-10 gap-2.5 rounded-full border border-border/70 bg-background/80 px-2 pr-3 hover:bg-muted"
                                data-test="profile-dropdown-trigger"
                            >
                                <Avatar className="size-7 overflow-hidden rounded-full ring-2 ring-brand-primary/25">
                                    <AvatarImage
                                        src={auth.user.avatar}
                                        alt={auth.user.name}
                                    />
                                    <AvatarFallback className="bg-brand-secondary text-xs font-semibold text-white dark:bg-brand-primary dark:text-[#04131a]">
                                        {getInitials(auth.user.name)}
                                    </AvatarFallback>
                                </Avatar>
                                <span className="hidden max-w-[140px] truncate text-sm font-medium text-foreground sm:inline-block">
                                    {auth.user.name}
                                </span>
                                <ChevronDown className="hidden size-3.5 text-muted-foreground sm:inline-block" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                            className="w-60 rounded-2xl border-border/80 p-1.5 shadow-lg"
                            align="end"
                            sideOffset={8}
                        >
                            <UserMenuContent user={auth.user} />
                        </DropdownMenuContent>
                    </DropdownMenu>
                ) : null}
            </div>
        </header>
    );
}
