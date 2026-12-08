import { Head } from '@inertiajs/react';
import { Activity } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import {
    AdminTableShell,
    type AdminTableColumn,
} from '@/components/admin/admin-table-shell';
import { useAdminI18n } from '@/lib/admin-i18n';
import { dashboard } from '@/routes';
import { index as activityIndex } from '@/routes/admin/activity';

export default function AdminActivity() {
    const { t } = useAdminI18n();

    const columns: AdminTableColumn[] = [
        { key: 'timestamp', label: t('admin.activity.col.timestamp') },
        { key: 'actor', label: t('admin.activity.col.actor') },
        { key: 'action', label: t('admin.activity.col.action') },
        { key: 'resource', label: t('admin.activity.col.resource') },
        { key: 'status', label: t('admin.activity.col.status') },
    ];

    return (
        <>
            <Head title={t('admin.activity.title')} />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title={t('admin.activity.title')}
                    description={t('admin.activity.description')}
                    statusLabel={t('admin.activity.badge')}
                    statusTone="deferred"
                />

                <AdminTableShell
                    searchPlaceholder={t('admin.activity.searchPlaceholder')}
                    countLabel={t('admin.activity.countLabel')}
                    filterChips={[
                        t('admin.activity.filter.publishing'),
                        t('admin.activity.filter.drafts'),
                        t('admin.activity.filter.settings'),
                    ]}
                    sortLabel={t('table.sortNewest')}
                    columns={columns}
                    selectable={false}
                    hasRows={false}
                    emptyIcon={Activity}
                    emptyBadge={t('admin.activity.emptyBadge')}
                    emptyTitle={t('admin.activity.emptyTitle')}
                    emptyDescription={t('admin.activity.emptyDesc')}
                />
            </div>
        </>
    );
}

AdminActivity.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            titleKey: 'nav.dashboard' as const,
            href: dashboard(),
        },
        {
            title: 'Activity',
            titleKey: 'nav.activity' as const,
            href: activityIndex(),
        },
    ],
};
