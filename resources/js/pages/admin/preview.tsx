import { Head } from '@inertiajs/react';
import { ExternalLink, Eye, Lock, SlidersHorizontal } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import { Button } from '@/components/ui/button';
import { getFixedPageTranslationKeys, useAdminI18n } from '@/lib/admin-i18n';
import { dashboard } from '@/routes';
import { index as previewIndex } from '@/routes/admin/preview';
import type { FixedPageSummary } from '@/types';

interface AdminPreviewProps {
    fixedPages: FixedPageSummary[];
}

export default function AdminPreview({ fixedPages }: AdminPreviewProps) {
    const { t } = useAdminI18n();

    return (
        <>
            <Head title={t('admin.preview.title')} />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title={t('admin.preview.title')}
                    description={t('admin.preview.description')}
                    statusLabel={t('admin.preview.badge')}
                    statusTone="pending"
                />

                <div className="rounded-[20px] border border-border/80 bg-card p-6 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                            <Eye className="size-5" />
                        </span>
                        <div className="space-y-1.5">
                            <h2 className="text-base font-semibold text-foreground">
                                {t('admin.preview.noticeTitle')}
                            </h2>
                            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                                {t('admin.preview.noticePrefix')}
                                <code>content_snapshots</code>
                                {t('admin.preview.noticeSuffix')}
                            </p>
                        </div>
                    </div>
                </div>

                <section className="grid gap-4 md:grid-cols-2">
                    {fixedPages.map((page) => {
                        const pageKeys = getFixedPageTranslationKeys(page.key);
                        const localizedTitle = pageKeys
                            ? t(pageKeys.titleKey)
                            : page.title;

                        return (
                            <div
                                key={page.key}
                                className="flex flex-col justify-between gap-4 rounded-[20px] border border-border/80 bg-card p-5 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none"
                            >
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <h3 className="text-base font-semibold text-foreground">
                                            {t('admin.preview.cardTitle', {
                                                page: localizedTitle,
                                            })}
                                        </h3>
                                        <AdminStatusBadge tone="pending">
                                            {t('admin.preview.pendingNsv04')}
                                        </AdminStatusBadge>
                                    </div>
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        {t('admin.preview.cardDescPrefix')}
                                        <code>{page.key}</code>
                                        {t('admin.preview.cardDescMiddle')}
                                        <code>site_settings</code>
                                        {t('admin.preview.cardDescSuffix')}
                                    </p>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3.5">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        disabled
                                        className="h-8 rounded-full px-3.5 text-xs"
                                    >
                                        <Lock className="size-3.5" />
                                        {t('admin.preview.openDraftPreview')}
                                    </Button>
                                    <a
                                        href={page.path}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-secondary transition-colors hover:text-brand-primary dark:text-brand-primary"
                                    >
                                        {t('admin.preview.openLivePath', {
                                            path: page.path,
                                        })}
                                        <ExternalLink className="size-3.5" />
                                    </a>
                                </div>
                            </div>
                        );
                    })}

                    <div className="flex flex-col justify-between gap-4 rounded-[20px] border border-border/80 bg-card p-5 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                                    <SlidersHorizontal className="size-4 text-brand-primary" />
                                    {t('admin.preview.settingsTitle')}
                                </h3>
                                <AdminStatusBadge tone="pending">
                                    {t('admin.preview.pendingNsv05')}
                                </AdminStatusBadge>
                            </div>
                            <p className="text-xs leading-relaxed text-muted-foreground">
                                {t('admin.preview.settingsDescPrefix')}
                                <code>site_settings</code>
                                {t('admin.preview.settingsDescSuffix')}
                            </p>
                        </div>

                        <div className="flex items-center justify-between border-t border-border/70 pt-3.5">
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled
                                className="h-8 rounded-full px-3.5 text-xs"
                            >
                                <Lock className="size-3.5" />
                                {t('admin.preview.openSettingsPreview')}
                            </Button>
                            <span className="text-xs text-muted-foreground">
                                {t('admin.preview.documentLabel')}{' '}
                                <code>site_settings</code>
                            </span>
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
}

AdminPreview.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            titleKey: 'nav.dashboard' as const,
            href: dashboard(),
        },
        {
            title: 'Preview Website',
            titleKey: 'nav.preview' as const,
            href: previewIndex(),
        },
    ],
};
