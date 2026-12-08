import { Head } from '@inertiajs/react';
import AppearanceTabs from '@/components/appearance-tabs';
import Heading from '@/components/heading';
import { useAdminI18n } from '@/lib/admin-i18n';
import { edit as editAppearance } from '@/routes/appearance';

export default function Appearance() {
    const { t } = useAdminI18n();

    return (
        <>
            <Head title={t('settings.appearance.headTitle')} />

            <h1 className="sr-only">{t('settings.appearance.headTitle')}</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title={t('settings.appearance.heading')}
                    description={t('settings.appearance.description')}
                />
                <AppearanceTabs />
                <p className="rounded-xl border border-border/80 bg-muted/40 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                    {t('settings.appearance.note')}
                </p>
            </div>
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [
        {
            title: 'Appearance settings',
            titleKey: 'settings.appearance.headTitle' as const,
            href: editAppearance(),
        },
    ],
};
