import { ExternalLink, Moon, ShieldCheck, Sun } from 'lucide-react';
import { LanguageSwitcher } from '@/components/admin/language-switcher';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';
import { useAdminI18n } from '@/lib/admin-i18n';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    titleKey,
    description,
    descriptionKey,
}: AuthLayoutProps) {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const { t } = useAdminI18n();

    const isDark = resolvedAppearance === 'dark';
    const resolvedTitle = titleKey ? t(titleKey) : title;
    const resolvedDescription = descriptionKey
        ? t(descriptionKey)
        : description;

    const themeToggleLabel = isDark
        ? t('common.switchToLight')
        : t('common.switchToDark');

    return (
        <div className="relative flex min-h-svh flex-col bg-background text-foreground">
            {/* Subtle brand ambient backdrop */}
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 overflow-hidden"
            >
                <div className="absolute -top-32 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-brand-primary/10 blur-3xl dark:bg-brand-primary/12" />
                <div className="absolute right-0 -bottom-24 h-72 w-72 rounded-full bg-brand-secondary/10 blur-3xl dark:bg-brand-secondary/20" />
            </div>

            {/* Top utility bar */}
            <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
                <a
                    href={home.url()}
                    className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/85 px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-2xs backdrop-blur-sm transition-colors hover:border-brand-primary/50 hover:text-foreground"
                >
                    <ExternalLink className="size-3.5 text-brand-primary" />
                    <span>{t('common.backToWebsite')}</span>
                </a>

                <div className="flex items-center gap-2">
                    <LanguageSwitcher />
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                            updateAppearance(isDark ? 'light' : 'dark')
                        }
                        className="size-9 rounded-full border border-border/70 bg-card/85 text-foreground shadow-2xs hover:bg-muted"
                        aria-label={themeToggleLabel}
                        title={themeToggleLabel}
                        data-test="auth-theme-toggle"
                    >
                        {isDark ? (
                            <Sun className="size-4 text-brand-primary" />
                        ) : (
                            <Moon className="size-4 text-brand-secondary" />
                        )}
                    </Button>
                </div>
            </header>

            {/* Centered branded auth card */}
            <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-6 sm:px-6 md:py-10">
                <div className="w-full max-w-[440px]">
                    <div className="rounded-[22px] border border-border/80 bg-card p-6 shadow-[0_12px_36px_-16px_rgba(15,23,42,0.12)] sm:p-8 dark:shadow-none">
                        <div className="flex flex-col items-center text-center">
                            <div className="flex items-center gap-2.5">
                                <img
                                    src="/images/public/nusavera-header-v9.png"
                                    alt="Nusavera Teknologi"
                                    className="h-9 w-auto max-w-[164px] object-contain"
                                />
                                <span className="rounded-md bg-accent px-2 py-0.5 text-[11px] font-semibold tracking-wider text-accent-foreground uppercase">
                                    {t('common.cmsBadge')}
                                </span>
                            </div>

                            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-brand-primary/25 bg-accent/70 px-3 py-1 text-[11px] font-semibold text-accent-foreground">
                                <ShieldCheck className="size-3.5 text-brand-primary" />
                                {t('auth.privateAccessBadge')}
                            </span>

                            <div className="mt-4 space-y-1.5">
                                <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                                    {resolvedTitle}
                                </h1>
                                {resolvedDescription ? (
                                    <p className="text-sm leading-relaxed text-muted-foreground">
                                        {resolvedDescription}
                                    </p>
                                ) : null}
                            </div>
                        </div>

                        <div className="mt-6">{children}</div>
                    </div>

                    <p className="mt-5 text-center text-xs text-muted-foreground">
                        {t('auth.footerNote')}
                    </p>
                </div>
            </main>
        </div>
    );
}
