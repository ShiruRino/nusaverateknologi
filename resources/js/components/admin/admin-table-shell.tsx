import {
    ChevronLeft,
    ChevronRight,
    Filter,
    Search,
    SlidersHorizontal,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useAdminI18n } from '@/lib/admin-i18n';
import { cn } from '@/lib/utils';

export interface AdminTableColumn {
    key: string;
    label: string;
    align?: 'left' | 'right';
}

interface AdminTableShellProps {
    searchPlaceholder?: string;
    countLabel: string;
    filterChips?: string[];
    sortLabel?: string;
    toolbarAction?: ReactNode;
    columns: AdminTableColumn[];
    selectable?: boolean;
    hasRows?: boolean;
    children?: ReactNode;
    emptyIcon?: LucideIcon;
    emptyTitle?: string;
    emptyDescription?: string;
    emptyBadge?: string;
    paginationLabel?: string;
    className?: string;
}

export function AdminTableShell({
    searchPlaceholder,
    countLabel,
    filterChips = [],
    sortLabel,
    toolbarAction,
    columns,
    selectable = true,
    hasRows = false,
    children,
    emptyIcon: EmptyIcon,
    emptyTitle,
    emptyDescription,
    emptyBadge,
    paginationLabel,
    className,
}: AdminTableShellProps) {
    const { t } = useAdminI18n();

    const resolvedSearchPlaceholder =
        searchPlaceholder ?? t('table.searchDefault');
    const resolvedSortLabel = sortLabel ?? t('table.sortDefault');
    const resolvedEmptyTitle = emptyTitle ?? t('table.emptyTitleDefault');
    const resolvedEmptyDescription =
        emptyDescription ?? t('table.emptyDescDefault');
    const resolvedPaginationLabel =
        paginationLabel ?? t('table.paginationEmpty');

    return (
        <div
            className={cn(
                'overflow-hidden rounded-[20px] border border-border/80 bg-card shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none',
                className,
            )}
        >
            {/* Toolbar row matching reference */}
            <div className="flex flex-col gap-3 border-b border-border/70 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-1 flex-wrap items-center gap-3">
                    <div className="relative w-full max-w-xs">
                        <Search
                            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground/70"
                            aria-hidden="true"
                        />
                        <input
                            type="search"
                            disabled
                            placeholder={resolvedSearchPlaceholder}
                            aria-label={resolvedSearchPlaceholder}
                            className="h-10 w-full cursor-not-allowed rounded-full border border-border/80 bg-background/80 pr-4 pl-10 text-sm text-foreground placeholder:text-muted-foreground/70 disabled:opacity-70"
                        />
                    </div>
                    <span className="text-sm font-medium text-muted-foreground">
                        {countLabel}
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled
                        className="h-9 rounded-full border-border/80 bg-background/70 px-3.5 text-xs font-medium text-muted-foreground"
                    >
                        <SlidersHorizontal className="size-3.5" />
                        {resolvedSortLabel}
                    </Button>
                    {toolbarAction}
                </div>
            </div>

            {/* Filter chips & pagination strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-muted/25 px-4 py-3 sm:px-5">
                <div className="flex flex-wrap items-center gap-2">
                    <span
                        className="inline-flex size-8 items-center justify-center rounded-full border border-border/80 bg-card text-muted-foreground"
                        aria-hidden="true"
                    >
                        <Filter className="size-3.5" />
                    </span>
                    {filterChips.length > 0 ? (
                        filterChips.map((chip) => (
                            <span
                                key={chip}
                                className="inline-flex items-center rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-medium text-muted-foreground"
                            >
                                {chip}
                            </span>
                        ))
                    ) : (
                        <span className="text-xs text-muted-foreground">
                            {t('table.filtersReady')}
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <span>{resolvedPaginationLabel}</span>
                    <div className="flex items-center gap-1">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled
                            aria-label={t('table.previousPage')}
                            className="size-7 rounded-full"
                        >
                            <ChevronLeft className="size-3.5" />
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled
                            aria-label={t('table.nextPage')}
                            className="size-7 rounded-full"
                        >
                            <ChevronRight className="size-3.5" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Table area */}
            <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left">
                    <thead>
                        <tr className="border-b border-border/70 bg-muted/45">
                            {selectable ? (
                                <th className="w-12 px-4 py-3.5 sm:px-5">
                                    <Checkbox
                                        disabled
                                        aria-label={t('table.selectAllRows')}
                                    />
                                </th>
                            ) : null}
                            {columns.map((column) => (
                                <th
                                    key={column.key}
                                    className={cn(
                                        'px-4 py-3.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase sm:px-5',
                                        column.align === 'right' &&
                                            'text-right',
                                    )}
                                >
                                    {column.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    {hasRows ? (
                        <tbody className="divide-y divide-border/65 text-sm">
                            {children}
                        </tbody>
                    ) : (
                        <tbody>
                            <tr>
                                <td
                                    colSpan={
                                        columns.length + (selectable ? 1 : 0)
                                    }
                                    className="px-6 py-14 text-center"
                                >
                                    <div className="mx-auto flex max-w-md flex-col items-center gap-3">
                                        {EmptyIcon ? (
                                            <div className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                                                <EmptyIcon className="size-5" />
                                            </div>
                                        ) : null}
                                        {emptyBadge ? (
                                            <span className="rounded-full border border-border/80 bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                                                {emptyBadge}
                                            </span>
                                        ) : null}
                                        <div className="space-y-1">
                                            <h3 className="text-base font-semibold text-foreground">
                                                {resolvedEmptyTitle}
                                            </h3>
                                            <p className="text-sm leading-relaxed text-muted-foreground">
                                                {resolvedEmptyDescription}
                                            </p>
                                        </div>
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    )}
                </table>
            </div>
        </div>
    );
}
