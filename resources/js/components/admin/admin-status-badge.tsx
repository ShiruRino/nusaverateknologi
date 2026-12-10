import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type AdminBadgeTone =
    | 'brand'
    | 'ready'
    | 'pending'
    | 'deferred'
    | 'neutral'
    | 'inverted';

const toneClasses: Record<AdminBadgeTone, string> = {
    brand: 'bg-brand-primary/14 text-[#076e6a] border-brand-primary/25 dark:bg-brand-primary/18 dark:text-[#5eead4] dark:border-brand-primary/30',
    ready: 'bg-emerald-500/12 text-emerald-700 border-emerald-500/25 dark:bg-emerald-500/16 dark:text-emerald-300 dark:border-emerald-500/30',
    pending:
        'bg-amber-500/12 text-amber-800 border-amber-500/25 dark:bg-amber-500/16 dark:text-amber-300 dark:border-amber-500/30',
    deferred:
        'bg-slate-500/12 text-slate-700 border-slate-500/20 dark:bg-slate-400/14 dark:text-slate-300 dark:border-slate-400/25',
    neutral:
        'bg-muted text-muted-foreground border-border/80 dark:bg-muted/80 dark:text-muted-foreground',
    inverted: 'bg-white/18 text-white border-white/25 backdrop-blur-xs',
};

interface AdminStatusBadgeProps extends ComponentProps<'span'> {
    tone?: AdminBadgeTone;
    children: ReactNode;
}

export function AdminStatusBadge({
    tone = 'neutral',
    children,
    className,
    ...props
}: AdminStatusBadgeProps) {
    return (
        <span
            {...props}
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
                toneClasses[tone],
                className,
            )}
        >
            {children}
        </span>
    );
}
