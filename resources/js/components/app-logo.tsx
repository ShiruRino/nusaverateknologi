import { useAdminI18n } from '@/lib/admin-i18n';

export default function AppLogo() {
    const { t } = useAdminI18n();

    return (
        <div className="flex items-center gap-2.5">
            <div className="hidden size-8 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-white p-1 shadow-2xs group-data-[collapsible=icon]:flex dark:bg-[#0e1525]">
                <img
                    src="/apple-touch-icon.png"
                    alt="Nusavera"
                    className="size-6 object-contain"
                />
            </div>

            <div className="flex items-center gap-2 group-data-[collapsible=icon]:hidden">
                <img
                    src="/images/public/nusavera-header-v9.png"
                    alt="Nusavera Teknologi"
                    className="h-8 w-auto max-w-[152px] object-contain"
                />
                <span className="rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-accent-foreground uppercase">
                    {t('common.cmsBadge')}
                </span>
            </div>
        </div>
    );
}
