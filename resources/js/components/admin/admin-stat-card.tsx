import type { InertiaLinkProps } from '@inertiajs/react';
import { Link } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
    AdminStatusBadge,
    type AdminBadgeTone,
} from '@/components/admin/admin-status-badge';
import { cn } from '@/lib/utils';

interface AdminStatCardProps {
    label: string;
    value: string | number;
    caption: string;
    badgeLabel?: string;
    badgeTone?: AdminBadgeTone;
    icon?: LucideIcon;
    href?: NonNullable<InertiaLinkProps['href']>;
    hrefLabel?: string;
    featured?: boolean;
    className?: string;
}

export function AdminStatCard({
    label,
    value,
    caption,
    badgeLabel,
    badgeTone = 'neutral',
    icon: Icon,
    href,
    hrefLabel,
    featured = false,
    className,
}: AdminStatCardProps) {
    const actionButton = href ? (
        <Link
            href={href}
            prefetch
            aria-label={hrefLabel ?? `Open ${label}`}
            className={cn(
                'inline-flex size-10 shrink-0 items-center justify-center rounded-full transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                featured
                    ? 'bg-white text-brand-secondary shadow-xs hover:bg-white/95'
                    : 'bg-muted/85 text-foreground hover:bg-brand-primary/15 hover:text-brand-secondary dark:hover:text-brand-primary',
            )}
        >
            <ArrowUpRight className="size-4" />
        </Link>
    ) : Icon ? (
        <div
            className={cn(
                'inline-flex size-10 shrink-0 items-center justify-center rounded-full',
                featured
                    ? 'bg-white/18 text-white'
                    : 'bg-muted/85 text-muted-foreground',
            )}
        >
            <Icon className="size-4" />
        </div>
    ) : null;

    return (
        <div
            className={cn(
                'relative flex flex-col justify-between gap-5 overflow-hidden rounded-[20px] p-5 transition-shadow',
                featured
                    ? 'bg-gradient-to-br from-[#083d8e] via-[#0a639a] to-[#0eb4ad] text-white shadow-[0_12px_28px_-12px_rgba(8,61,142,0.55)]'
                    : 'border border-border/80 bg-card text-card-foreground shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] hover:shadow-[0_6px_20px_-8px_rgba(15,23,42,0.1)] dark:shadow-none',
                className,
            )}
        >
            <div className="flex items-start justify-between gap-3">
                <span
                    className={cn(
                        'text-sm font-medium',
                        featured ? 'text-white/90' : 'text-muted-foreground',
                    )}
                >
                    {label}
                </span>
                {actionButton}
            </div>

            <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-3xl font-bold tracking-tight tabular-nums">
                        {value}
                    </span>
                    {badgeLabel ? (
                        <AdminStatusBadge
                            tone={featured ? 'inverted' : badgeTone}
                        >
                            {badgeLabel}
                        </AdminStatusBadge>
                    ) : null}
                </div>

                <p
                    className={cn(
                        'text-xs leading-relaxed',
                        featured ? 'text-white/80' : 'text-muted-foreground',
                    )}
                >
                    {caption}
                </p>
            </div>
        </div>
    );
}
