import { Head } from '@inertiajs/react';
import { Globe, SearchCheck } from 'lucide-react';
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
import { index as seoIndex } from '@/routes/admin/seo';
import type { FixedPageSummary } from '@/types';

interface AdminSeoProps {
    fixedPages: FixedPageSummary[];
}

export default function AdminSeo({ fixedPages }: AdminSeoProps) {
    const { t } = useAdminI18n();

    const columns: AdminTableColumn[] = [
        { key: 'page', label: t('admin.seo.col.page') },
        { key: 'meta_title', label: t('admin.seo.col.metaTitle') },
        { key: 'meta_description', label: t('admin.seo.col.metaDesc') },
        { key: 'og_image', label: t('admin.seo.col.ogImage') },
        { key: 'status', label: t('admin.seo.col.status') },
        { key: 'actions', label: t('admin.seo.col.actions'), align: 'right' },
    ];

    return (
        <>
            <Head title={t('admin.seo.title')} />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title={t('admin.seo.title')}
                    description={t('admin.seo.description')}
                    statusLabel={t('admin.seo.badge')}
                    statusTone="pending"
                />

                <AdminTableShell
                    searchPlaceholder={t('admin.seo.searchPlaceholder')}
                    countLabel={t('admin.seo.countLabel', {
                        count: fixedPages.length,
                    })}
                    filterChips={[
                        t('admin.seo.filter.basic'),
                        t('admin.seo.filter.sitemap'),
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
                                        aria-label={t('admin.seo.selectRow', {
                                            page: localizedTitle,
                                        })}
                                    />
                                </td>
                                <td className="px-4 py-4 sm:px-5">
                                    <div className="flex items-center gap-3">
                                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                                            <SearchCheck className="size-4" />
                                        </span>
                                        <div>
                                            <p className="font-semibold text-foreground">
                                                {localizedTitle}
                                            </p>
                                            <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                                <Globe className="size-3" />
                                                <code>{page.path}</code>
                                            </p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-4 py-4 text-xs text-muted-foreground sm:px-5">
                                    {t('admin.seo.notConnectedYet')}
                                </td>
                                <td className="px-4 py-4 text-xs text-muted-foreground sm:px-5">
                                    {t('admin.seo.notConnectedYet')}
                                </td>
                                <td className="px-4 py-4 text-xs text-muted-foreground sm:px-5">
                                    {t('admin.seo.mediaSlot')}
                                </td>
                                <td className="px-4 py-4 sm:px-5">
                                    <AdminStatusBadge tone="pending">
                                        {t('admin.seo.pendingNsv04')}
                                    </AdminStatusBadge>
                                </td>
                                <td className="px-4 py-4 text-right sm:px-5">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        disabled
                                        className="h-8 rounded-full px-3 text-xs"
                                    >
                                        {t('admin.seo.editMetadata')}
                                    </Button>
                                </td>
                            </tr>
                        );
                    })}
                </AdminTableShell>
            </div>
        </>
    );
}

AdminSeo.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            titleKey: 'nav.dashboard' as const,
            href: dashboard(),
        },
        {
            title: 'SEO',
            titleKey: 'nav.seo' as const,
            href: seoIndex(),
        },
    ],
};
