import { Head } from '@inertiajs/react';
import { ExternalLink, FileText, Layers, Lock } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import {
    AdminTableShell,
    type AdminTableColumn,
} from '@/components/admin/admin-table-shell';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { getFixedPageTranslationKeys, useAdminI18n } from '@/lib/admin-i18n';
import { dashboard } from '@/routes';
import { index as pagesIndex } from '@/routes/admin/pages';
import type { FixedPageSummary } from '@/types';

interface AdminPagesProps {
    fixedPages: FixedPageSummary[];
}

const accentBars = [
    'bg-gradient-to-r from-[#083d8e] to-[#0eb4ad]',
    'bg-gradient-to-r from-[#0eb4ad] to-[#2dd4bf]',
    'bg-gradient-to-r from-[#083d8e] to-[#3b82f6]',
];

export default function AdminPages({ fixedPages }: AdminPagesProps) {
    const { t } = useAdminI18n();

    const columns: AdminTableColumn[] = [
        { key: 'page', label: t('admin.pages.col.page') },
        { key: 'route', label: t('admin.pages.col.route') },
        { key: 'essential', label: t('admin.pages.col.essential') },
        { key: 'cms_status', label: t('admin.pages.col.status') },
        { key: 'actions', label: t('admin.pages.col.actions'), align: 'right' },
    ];

    return (
        <>
            <Head title={t('admin.pages.title')} />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title={t('admin.pages.title')}
                    description={t('admin.pages.description')}
                    statusLabel={t('admin.pages.badge')}
                    statusTone="pending"
                    actions={
                        <Button
                            type="button"
                            disabled
                            className="h-10 rounded-full px-4 text-xs font-semibold"
                        >
                            <Layers className="size-3.5" />
                            {t('admin.pages.actionBuilder')}
                        </Button>
                    }
                />

                {/* Top accent-cap cards inspired by reference list header */}
                <section className="grid gap-4 md:grid-cols-3">
                    {fixedPages.map((page, idx) => {
                        const pageKeys = getFixedPageTranslationKeys(page.key);
                        const localizedTitle = pageKeys
                            ? t(pageKeys.titleKey)
                            : page.title;
                        const localizedSummary = pageKeys
                            ? t(pageKeys.summaryKey)
                            : page.summary;

                        return (
                            <div
                                key={page.key}
                                className="overflow-hidden rounded-[20px] border border-border/80 bg-card shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none"
                            >
                                <div
                                    className={`flex items-center justify-between px-5 py-3 text-white ${accentBars[idx % accentBars.length]}`}
                                >
                                    <span className="text-sm font-semibold">
                                        {t('admin.pages.pageCardTitle', {
                                            page: localizedTitle,
                                        })}
                                    </span>
                                    <code className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-medium text-white">
                                        {page.path}
                                    </code>
                                </div>
                                <div className="space-y-3 p-5">
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        {localizedSummary}
                                    </p>
                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                                            <Lock className="size-3.5 text-brand-primary" />
                                            {page.essential_section}
                                        </span>
                                        <a
                                            href={page.path}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-secondary transition-colors hover:text-brand-primary dark:text-brand-primary"
                                        >
                                            {t('admin.pages.viewLive')}
                                            <ExternalLink className="size-3" />
                                        </a>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </section>

                {/* Reference-styled table for fixed pages */}
                <AdminTableShell
                    searchPlaceholder={t('admin.pages.searchPlaceholder')}
                    countLabel={t('admin.pages.countLabel', {
                        count: fixedPages.length,
                    })}
                    filterChips={[
                        t('admin.pages.filter.fixedScope'),
                        t('admin.pages.filter.snapshotPending'),
                    ]}
                    columns={columns}
                    hasRows={fixedPages.length > 0}
                    paginationLabel={t('table.paginationRange', {
                        count: fixedPages.length,
                    })}
                >
                    {fixedPages.map((page) => {
                        const pageKeys = getFixedPageTranslationKeys(page.key);
                        const localizedTitle = pageKeys
                            ? t(pageKeys.titleKey)
                            : page.title;

                        return (
                            <tr
                                key={page.key}
                                className="transition-colors hover:bg-muted/30"
                            >
                                <td className="px-4 py-4 sm:px-5">
                                    <Checkbox
                                        disabled
                                        aria-label={t('admin.pages.selectRow', {
                                            page: localizedTitle,
                                        })}
                                    />
                                </td>
                                <td className="px-4 py-4 sm:px-5">
                                    <div className="flex items-center gap-3">
                                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                                            <FileText className="size-4" />
                                        </span>
                                        <div>
                                            <p className="font-semibold text-foreground">
                                                {localizedTitle}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {t('admin.pages.documentKey')}{' '}
                                                <code>{page.key}</code>
                                            </p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-4 py-4 sm:px-5">
                                    <code className="rounded-lg bg-muted px-2 py-1 text-xs font-medium text-foreground">
                                        {page.path}
                                    </code>
                                </td>
                                <td className="px-4 py-4 sm:px-5">
                                    <AdminStatusBadge tone="brand">
                                        {page.essential_section}
                                    </AdminStatusBadge>
                                </td>
                                <td className="px-4 py-4 sm:px-5">
                                    <AdminStatusBadge tone="pending">
                                        {t('admin.pages.statusPending')}
                                    </AdminStatusBadge>
                                </td>
                                <td className="px-4 py-4 text-right sm:px-5">
                                    <div className="inline-flex items-center justify-end gap-2">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            disabled
                                            className="h-8 rounded-full px-3 text-xs"
                                        >
                                            {t('admin.pages.editSections')}
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            asChild
                                            className="h-8 rounded-full px-3 text-xs text-brand-secondary hover:text-brand-primary dark:text-brand-primary"
                                        >
                                            <a
                                                href={page.path}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                {t('admin.pages.live')}
                                                <ExternalLink className="size-3.5" />
                                            </a>
                                        </Button>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </AdminTableShell>
            </div>
        </>
    );
}

AdminPages.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            titleKey: 'nav.dashboard' as const,
            href: dashboard(),
        },
        {
            title: 'Pages',
            titleKey: 'nav.pages' as const,
            href: pagesIndex(),
        },
    ],
};
