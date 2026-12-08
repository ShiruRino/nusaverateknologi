import { Check, ChevronDown, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ADMIN_LOCALES, useAdminI18n } from '@/lib/admin-i18n';
import { cn } from '@/lib/utils';

interface LanguageSwitcherProps {
    className?: string;
}

export function LanguageSwitcher({ className }: LanguageSwitcherProps) {
    const { locale, t, setLocale, isSwitching } = useAdminI18n();
    const activeLocale =
        ADMIN_LOCALES.find((item) => item.code === locale) ?? ADMIN_LOCALES[0];

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isSwitching}
                    aria-label={t('common.selectLanguage')}
                    title={t('common.selectLanguage')}
                    data-test="language-switcher"
                    className={cn(
                        'h-9 gap-1.5 rounded-full border border-border/70 bg-background/80 px-2.5 text-xs font-semibold text-foreground hover:bg-muted',
                        className,
                    )}
                >
                    <Globe className="size-3.5 text-brand-primary" />
                    <span>{activeLocale.shortLabel}</span>
                    <ChevronDown className="size-3 text-muted-foreground" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-48 rounded-2xl border-border/80 p-1.5 shadow-lg"
            >
                {ADMIN_LOCALES.map((option) => {
                    const isActive = option.code === locale;

                    return (
                        <DropdownMenuItem
                            key={option.code}
                            onSelect={() => setLocale(option.code)}
                            data-test={`locale-option-${option.code}`}
                            className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-sm"
                        >
                            <span className="flex items-center gap-2">
                                <span className="inline-flex w-6 justify-center rounded-md bg-muted px-1 py-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground">
                                    {option.shortLabel}
                                </span>
                                <span className="font-medium text-foreground">
                                    {option.label}
                                </span>
                            </span>
                            {isActive ? (
                                <Check className="size-4 text-brand-primary" />
                            ) : null}
                        </DropdownMenuItem>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
