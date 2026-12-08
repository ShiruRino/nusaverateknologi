import { Head } from '@inertiajs/react';
import {
    Building2,
    Lock,
    MapPin,
    Phone,
    Share2,
    SlidersHorizontal,
} from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import { Button } from '@/components/ui/button';
import { useAdminI18n } from '@/lib/admin-i18n';
import { dashboard } from '@/routes';
import { index as settingsIndex } from '@/routes/admin/settings';

export default function AdminGlobalSettings() {
    const { t } = useAdminI18n();

    const settingGroups = [
        {
            key: 'branding',
            title: t('admin.settings.group.branding.title'),
            icon: Building2,
            description: t('admin.settings.group.branding.desc'),
            fields: [
                'site_name',
                'logo_media_id',
                'logo_alt',
                'footer_copyright',
            ],
        },
        {
            key: 'contact',
            title: t('admin.settings.group.contact.title'),
            icon: Phone,
            description: t('admin.settings.group.contact.desc'),
            fields: ['email', 'phone_display', 'phone_href', 'address'],
        },
        {
            key: 'map',
            title: t('admin.settings.group.map.title'),
            icon: MapPin,
            description: t('admin.settings.group.map.desc'),
            fields: ['latitude', 'longitude', 'zoom', 'marker_label'],
        },
        {
            key: 'social_links',
            title: t('admin.settings.group.social.title'),
            icon: Share2,
            description: t('admin.settings.group.social.desc'),
            fields: ['platform', 'label', 'url', 'is_active'],
        },
    ];

    return (
        <>
            <Head title={t('admin.settings.title')} />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title={t('admin.settings.title')}
                    description={t('admin.settings.description')}
                    statusLabel={t('admin.settings.badge')}
                    statusTone="pending"
                    actions={
                        <Button
                            type="button"
                            disabled
                            className="h-10 rounded-full px-4 text-xs font-semibold"
                        >
                            <SlidersHorizontal className="size-3.5" />
                            {t('admin.settings.saveDraftPending')}
                        </Button>
                    }
                />

                <div className="flex items-start gap-3 rounded-[20px] border border-brand-primary/25 bg-accent/60 p-4 dark:bg-accent/40">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-secondary dark:text-brand-primary">
                        <Lock className="size-4" />
                    </span>
                    <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-foreground">
                            {t('admin.settings.navPolicyTitle')}
                        </p>
                        <p className="text-xs text-muted-foreground">
                            {t('admin.settings.navPolicyPrefix')}
                            <code>/</code>, <code>/about</code>,{' '}
                            <code>/contact</code>
                            {t('admin.settings.navPolicySuffix')}
                        </p>
                    </div>
                </div>

                <section className="grid gap-5 md:grid-cols-2">
                    {settingGroups.map((group) => {
                        const Icon = group.icon;

                        return (
                            <div
                                key={group.key}
                                className="flex flex-col justify-between gap-4 rounded-[20px] border border-border/80 bg-card p-5 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none"
                            >
                                <div className="space-y-3">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                                                <Icon className="size-4" />
                                            </span>
                                            <div>
                                                <h2 className="text-base font-semibold text-foreground">
                                                    {group.title}
                                                </h2>
                                                <p className="text-xs text-muted-foreground">
                                                    {t(
                                                        'admin.settings.schemaKey',
                                                    )}{' '}
                                                    <code>{group.key}</code>
                                                </p>
                                            </div>
                                        </div>
                                        <AdminStatusBadge tone="pending">
                                            {t('admin.settings.pendingNsv05')}
                                        </AdminStatusBadge>
                                    </div>

                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        {group.description}
                                    </p>
                                </div>

                                <div className="space-y-2 border-t border-border/70 pt-3.5">
                                    <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                        {t('admin.settings.plannedFields')}
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {group.fields.map((field) => (
                                            <code
                                                key={field}
                                                className="rounded-lg border border-border/80 bg-background px-2.5 py-1 text-[11px] font-medium text-foreground/85"
                                            >
                                                {field}
                                            </code>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </section>
            </div>
        </>
    );
}

AdminGlobalSettings.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            titleKey: 'nav.dashboard' as const,
            href: dashboard(),
        },
        {
            title: 'Global Settings',
            titleKey: 'nav.settings' as const,
            href: settingsIndex(),
        },
    ],
};
