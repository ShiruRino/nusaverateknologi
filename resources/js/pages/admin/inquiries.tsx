import { Head } from '@inertiajs/react';
import { Inbox } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import {
    AdminTableShell,
    type AdminTableColumn,
} from '@/components/admin/admin-table-shell';
import { useAdminI18n } from '@/lib/admin-i18n';
import { dashboard } from '@/routes';
import { index as inquiriesIndex } from '@/routes/admin/inquiries';

export default function AdminInquiries() {
    const { t } = useAdminI18n();

    const columns: AdminTableColumn[] = [
        { key: 'sender', label: t('admin.inquiries.col.sender') },
        { key: 'email', label: t('admin.inquiries.col.email') },
        { key: 'message', label: t('admin.inquiries.col.message') },
        { key: 'status', label: t('admin.inquiries.col.status') },
        { key: 'received', label: t('admin.inquiries.col.received') },
        {
            key: 'actions',
            label: t('admin.inquiries.col.actions'),
            align: 'right',
        },
    ];

    const statusStrips = [
        {
            label: t('admin.inquiries.strip.new'),
            accent: 'bg-gradient-to-r from-[#083d8e] to-[#3b82f6]',
            caption: t('admin.inquiries.strip.newCaption'),
        },
        {
            label: t('admin.inquiries.strip.read'),
            accent: 'bg-gradient-to-r from-amber-500 to-amber-400',
            caption: t('admin.inquiries.strip.readCaption'),
        },
        {
            label: t('admin.inquiries.strip.contacted'),
            accent: 'bg-gradient-to-r from-[#0eb4ad] to-[#2dd4bf]',
            caption: t('admin.inquiries.strip.contactedCaption'),
        },
        {
            label: t('admin.inquiries.strip.archived'),
            accent: 'bg-gradient-to-r from-slate-500 to-slate-400',
            caption: t('admin.inquiries.strip.archivedCaption'),
        },
    ];

    return (
        <>
            <Head title={t('admin.inquiries.title')} />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title={t('admin.inquiries.title')}
                    description={t('admin.inquiries.description')}
                    statusLabel={t('admin.inquiries.badge')}
                    statusTone="pending"
                />

                {/* Reference-inspired colored top-cap status overview */}
                <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {statusStrips.map((strip) => (
                        <div
                            key={strip.label}
                            className="overflow-hidden rounded-[20px] border border-border/80 bg-card shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none"
                        >
                            <div
                                className={`px-4 py-2.5 text-xs font-semibold tracking-wide text-white ${strip.accent}`}
                            >
                                {strip.label}
                            </div>
                            <div className="flex items-baseline justify-between gap-2 p-4">
                                <span className="text-2xl font-bold text-foreground">
                                    —
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    {strip.caption}
                                </span>
                            </div>
                        </div>
                    ))}
                </section>

                <AdminTableShell
                    searchPlaceholder={t('admin.inquiries.searchPlaceholder')}
                    countLabel={t('admin.inquiries.countLabel')}
                    filterChips={[
                        t('admin.inquiries.strip.new'),
                        t('admin.inquiries.strip.read'),
                        t('admin.inquiries.strip.contacted'),
                        t('admin.inquiries.strip.archived'),
                    ]}
                    sortLabel={t('table.sortNewest')}
                    columns={columns}
                    hasRows={false}
                    emptyIcon={Inbox}
                    emptyBadge={t('admin.inquiries.emptyBadge')}
                    emptyTitle={t('admin.inquiries.emptyTitle')}
                    emptyDescription={t('admin.inquiries.emptyDesc')}
                />
            </div>
        </>
    );
}

AdminInquiries.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            titleKey: 'nav.dashboard' as const,
            href: dashboard(),
        },
        {
            title: 'Contact Inquiries',
            titleKey: 'nav.inquiries' as const,
            href: inquiriesIndex(),
        },
    ],
};
