import { Head } from '@inertiajs/react';
import { Image, ShieldCheck, Upload } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import {
    AdminTableShell,
    type AdminTableColumn,
} from '@/components/admin/admin-table-shell';
import { Button } from '@/components/ui/button';
import { useAdminI18n } from '@/lib/admin-i18n';
import { dashboard } from '@/routes';
import { index as mediaIndex } from '@/routes/admin/media';

export default function AdminMedia() {
    const { t } = useAdminI18n();

    const columns: AdminTableColumn[] = [
        { key: 'preview', label: t('admin.media.col.asset') },
        { key: 'mime', label: t('admin.media.col.type') },
        { key: 'size', label: t('admin.media.col.size') },
        { key: 'usage', label: t('admin.media.col.usage') },
        { key: 'uploaded', label: t('admin.media.col.uploaded') },
        { key: 'actions', label: t('admin.media.col.actions'), align: 'right' },
    ];

    return (
        <>
            <Head title={t('admin.media.title')} />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title={t('admin.media.title')}
                    description={t('admin.media.description')}
                    statusLabel={t('admin.media.badge')}
                    statusTone="pending"
                    actions={
                        <Button
                            type="button"
                            disabled
                            className="h-10 rounded-full px-4 text-xs font-semibold"
                        >
                            <Upload className="size-3.5" />
                            {t('admin.media.uploadPending')}
                        </Button>
                    }
                />

                <div className="flex flex-col gap-3 rounded-[20px] border border-brand-primary/25 bg-accent/60 p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-accent/40">
                    <div className="flex items-start gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-secondary dark:text-brand-primary">
                            <ShieldCheck className="size-4" />
                        </span>
                        <div className="space-y-0.5">
                            <p className="text-sm font-semibold text-foreground">
                                {t('admin.media.policyTitle')}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {t('admin.media.policyPrefix')}
                                <code>GET /media/&#123;media&#125;</code>
                                {t('admin.media.policySuffix')}
                            </p>
                        </div>
                    </div>
                </div>

                <AdminTableShell
                    searchPlaceholder={t('admin.media.searchPlaceholder')}
                    countLabel={t('admin.media.countLabel')}
                    filterChips={[
                        t('admin.media.filter.allTypes'),
                        t('admin.media.filter.referenced'),
                        t('admin.media.filter.unreferenced'),
                    ]}
                    columns={columns}
                    hasRows={false}
                    emptyIcon={Image}
                    emptyBadge={t('admin.media.emptyBadge')}
                    emptyTitle={t('admin.media.emptyTitle')}
                    emptyDescription={t('admin.media.emptyDesc')}
                />
            </div>
        </>
    );
}

AdminMedia.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            titleKey: 'nav.dashboard' as const,
            href: dashboard(),
        },
        {
            title: 'Media Library',
            titleKey: 'nav.media' as const,
            href: mediaIndex(),
        },
    ],
};
