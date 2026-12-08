import { AdminRouteSkeleton } from '@/components/admin/admin-skeletons';
import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { useAdminNavigationLoading } from '@/hooks/use-admin-navigation-loading';
import { useAdminI18n } from '@/lib/admin-i18n';
import type { AppLayoutProps } from '@/types';

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    const { isNavigating, variant } = useAdminNavigationLoading();
    const { t } = useAdminI18n();

    return (
        <AppShell variant="sidebar">
            <AppSidebar />
            <AppContent
                variant="sidebar"
                className="min-w-0 overflow-x-clip bg-background"
            >
                <AppSidebarHeader breadcrumbs={breadcrumbs} />
                <div
                    aria-busy={isNavigating}
                    className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-6 md:px-6 lg:px-8"
                >
                    {isNavigating ? (
                        <>
                            <span className="sr-only" role="status">
                                {t('common.loadingContent')}
                            </span>
                            <AdminRouteSkeleton variant={variant} />
                        </>
                    ) : (
                        children
                    )}
                </div>
            </AppContent>
        </AppShell>
    );
}
