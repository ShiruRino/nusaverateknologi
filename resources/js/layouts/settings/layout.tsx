import { Link } from '@inertiajs/react';
import { Palette, Shield, UserRoundCog } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useAdminI18n } from '@/lib/admin-i18n';
import { cn, toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { NavItem } from '@/types';

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const { t } = useAdminI18n();

    const sidebarNavItems: NavItem[] = [
        {
            title: t('nav.profile'),
            href: edit(),
            icon: UserRoundCog,
        },
        {
            title: t('nav.security'),
            href: editSecurity(),
            icon: Shield,
        },
        {
            title: t('nav.appearance'),
            href: editAppearance(),
            icon: Palette,
        },
    ];

    return (
        <div className="space-y-6">
            <Heading
                title={t('settings.layout.title')}
                description={t('settings.layout.description')}
            />

            <div className="rounded-[20px] border border-border/80 bg-card p-6 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none">
                <div className="flex flex-col lg:flex-row lg:space-x-10">
                    <aside className="w-full max-w-xl lg:w-52">
                        <nav
                            className="flex flex-col space-y-1 space-x-0"
                            aria-label={t('settings.layout.navAria')}
                        >
                            {sidebarNavItems.map((item, index) => (
                                <Button
                                    key={`${toUrl(item.href)}-${index}`}
                                    size="sm"
                                    variant="ghost"
                                    asChild
                                    className={cn(
                                        'h-10 w-full justify-start gap-2.5 rounded-xl px-3 font-medium',
                                        {
                                            'bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90 hover:text-sidebar-primary-foreground':
                                                isCurrentOrParentUrl(item.href),
                                        },
                                    )}
                                >
                                    <Link href={item.href}>
                                        {item.icon && (
                                            <item.icon className="size-4 shrink-0" />
                                        )}
                                        {item.title}
                                    </Link>
                                </Button>
                            ))}
                        </nav>
                    </aside>

                    <Separator className="my-6 lg:hidden" />

                    <div className="flex-1 md:max-w-2xl">
                        <section className="max-w-xl space-y-10">
                            {children}
                        </section>
                    </div>
                </div>
            </div>
        </div>
    );
}
