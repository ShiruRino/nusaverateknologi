import {
    AlertCircle,
    Check,
    ChevronLeft,
    ChevronRight,
    Image,
    RotateCcw,
    Search,
    X,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdminI18n } from '@/lib/admin-i18n';
import { formatFileSize, formatMediaTypeLabel } from '@/lib/media-utils';
import { cn } from '@/lib/utils';
import { picker as mediaPicker } from '@/routes/admin/media';
import type { MediaPickerItem, MediaTypeFilter } from '@/types';

export interface MediaPickerDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    selectedMediaId?: number | null;
    onSelect: (media: MediaPickerItem) => void;
    allowedTypes?: Array<Exclude<MediaTypeFilter, 'all'>>;
    title?: string;
    description?: string;
}

interface PickerApiResponse {
    data: MediaPickerItem[];
    meta: {
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
    };
}

export function MediaPickerDialog({
    open,
    onOpenChange,
    selectedMediaId = null,
    onSelect,
    allowedTypes,
    title,
    description,
}: MediaPickerDialogProps) {
    const { t } = useAdminI18n();
    const initialType: MediaTypeFilter =
        allowedTypes && allowedTypes.length === 1 ? allowedTypes[0] : 'all';

    const [searchInput, setSearchInput] = useState('');
    const [appliedSearch, setAppliedSearch] = useState('');
    const [searchRevision, setSearchRevision] = useState(0);
    const [typeFilter, setTypeFilter] = useState<MediaTypeFilter>(initialType);
    const [page, setPage] = useState(1);
    const [items, setItems] = useState<MediaPickerItem[]>([]);
    const [meta, setMeta] = useState({
        current_page: 1,
        last_page: 1,
        per_page: 12,
        total: 0,
    });
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const [pendingSelection, setPendingSelection] =
        useState<MediaPickerItem | null>(null);

    const availableTypes: MediaTypeFilter[] =
        allowedTypes && allowedTypes.length > 0
            ? allowedTypes.length === 1
                ? [allowedTypes[0]]
                : ['all', ...allowedTypes]
            : ['all', 'png', 'jpeg', 'webp', 'svg'];

    useEffect(() => {
        if (!open) {
            return;
        }

        setSearchInput('');
        setAppliedSearch('');
        setTypeFilter(initialType);
        setPage(1);
        setPendingSelection(null);
    }, [open, initialType]);

    const fetchMedia = useCallback(
        async (signal?: AbortSignal) => {
            setLoading(true);
            setLoadError(false);

            try {
                const query: Record<string, string | number> = { page };
                if (appliedSearch !== '') {
                    query.search = appliedSearch;
                }
                if (typeFilter !== 'all') {
                    query.type = typeFilter;
                }

                const response = await fetch(mediaPicker.url({ query }), {
                    method: 'GET',
                    credentials: 'same-origin',
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    signal,
                });

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                const payload = (await response.json()) as PickerApiResponse;
                setItems(payload.data);
                setMeta(payload.meta);

                if (selectedMediaId !== null) {
                    const matched = payload.data.find(
                        (item) => item.id === selectedMediaId,
                    );
                    if (matched) {
                        setPendingSelection((current) => current ?? matched);
                    }
                }
            } catch (error) {
                if ((error as Error).name === 'AbortError') {
                    return;
                }

                setLoadError(true);
            } finally {
                if (!signal?.aborted) {
                    setLoading(false);
                }
            }
        },
        [appliedSearch, page, searchRevision, selectedMediaId, typeFilter],
    );

    useEffect(() => {
        if (!open) {
            return;
        }

        const controller = new AbortController();
        void fetchMedia(controller.signal);

        return () => controller.abort();
    }, [open, fetchMedia]);

    const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const trimmed = searchInput.trim();
        setSearchInput(trimmed);
        setAppliedSearch(trimmed);
        setPage(1);
        setSearchRevision((revision) => revision + 1);
    };

    const handleClearSearch = () => {
        setSearchInput('');

        if (appliedSearch !== '') {
            setAppliedSearch('');
            setPage(1);
        }
    };

    const handleResetFilters = () => {
        setSearchInput('');
        setAppliedSearch('');
        setTypeFilter(initialType);
        setPage(1);
    };

    const hasActiveFilters = appliedSearch !== '' || typeFilter !== initialType;

    const handleCancel = () => {
        setPendingSelection(null);
        onOpenChange(false);
    };

    const handleConfirm = () => {
        if (!pendingSelection) {
            return;
        }

        onSelect(pendingSelection);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[90vh] flex-col rounded-[20px] sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>
                        {title ?? t('admin.media.picker.title')}
                    </DialogTitle>
                    <DialogDescription>
                        {description ?? t('admin.media.picker.description')}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <form
                        role="search"
                        aria-label={t('admin.media.searchFormLabel')}
                        onSubmit={handleSearchSubmit}
                        className="flex flex-1 items-center gap-2"
                    >
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                type="text"
                                inputMode="search"
                                value={searchInput}
                                onChange={(event) =>
                                    setSearchInput(event.target.value)
                                }
                                placeholder={t(
                                    'admin.media.picker.searchPlaceholder',
                                )}
                                aria-label={t(
                                    'admin.media.picker.searchPlaceholder',
                                )}
                                className={
                                    searchInput !== '' || appliedSearch !== ''
                                        ? 'h-9 rounded-full pr-9 pl-9'
                                        : 'h-9 rounded-full pl-9'
                                }
                            />
                            {searchInput !== '' || appliedSearch !== '' ? (
                                <button
                                    type="button"
                                    onClick={handleClearSearch}
                                    aria-label={t('admin.media.searchClear')}
                                    title={t('admin.media.searchClear')}
                                    className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:outline-none"
                                >
                                    <X className="size-3.5" />
                                </button>
                            ) : null}
                        </div>
                        <Button
                            type="submit"
                            size="sm"
                            disabled={loading}
                            className="h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold"
                        >
                            <Search className="size-3.5" />
                            {t('admin.media.searchSubmit')}
                        </Button>
                    </form>

                    <div className="flex flex-wrap items-center gap-1.5">
                        {availableTypes.map((typeOption) => {
                            const active = typeFilter === typeOption;

                            return (
                                <Button
                                    key={typeOption}
                                    type="button"
                                    size="sm"
                                    variant={active ? 'default' : 'outline'}
                                    onClick={() => {
                                        setTypeFilter(typeOption);
                                        setPage(1);
                                    }}
                                    className="h-8 rounded-full px-3 text-xs"
                                >
                                    {typeOption === 'all'
                                        ? t('admin.media.filter.allTypes')
                                        : typeOption.toUpperCase()}
                                </Button>
                            );
                        })}
                    </div>
                </div>

                <div
                    className="min-h-[280px] flex-1 overflow-y-auto pr-1"
                    aria-busy={loading}
                >
                    {loading ? (
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                            {Array.from({ length: 8 }).map((_, index) => (
                                <div
                                    key={index}
                                    className="overflow-hidden rounded-2xl border border-border/80 bg-card"
                                >
                                    <Skeleton className="aspect-[16/10] w-full rounded-none" />
                                    <div className="space-y-1.5 p-2.5">
                                        <Skeleton className="h-3.5 w-3/4" />
                                        <Skeleton className="h-3 w-1/2" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : loadError ? (
                        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border/70 bg-muted/20 py-12 text-center">
                            <AlertCircle className="size-8 text-destructive" />
                            <p className="text-sm font-medium text-foreground">
                                {t('admin.media.picker.errorTitle')}
                            </p>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => void fetchMedia()}
                                className="rounded-full"
                            >
                                {t('admin.media.picker.retry')}
                            </Button>
                        </div>
                    ) : items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/80 bg-muted/20 py-12 text-center">
                            <Image className="size-8 text-muted-foreground" />
                            <p className="text-sm font-semibold text-foreground">
                                {t('admin.media.emptyFilteredTitle')}
                            </p>
                            <p className="max-w-sm text-xs text-muted-foreground">
                                {t('admin.media.emptyFilteredDesc')}
                            </p>
                            {hasActiveFilters ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={handleResetFilters}
                                    className="mt-2 rounded-full"
                                >
                                    <RotateCcw className="size-3.5" />
                                    {t('admin.media.filter.reset')}
                                </Button>
                            ) : null}
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                            {items.map((item) => {
                                const isSelected =
                                    pendingSelection?.id === item.id;

                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() =>
                                            setPendingSelection(item)
                                        }
                                        aria-pressed={isSelected}
                                        className={cn(
                                            'group relative flex flex-col overflow-hidden rounded-2xl border text-left transition-all focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:outline-none',
                                            isSelected
                                                ? 'border-brand-primary bg-brand-primary/5 ring-2 ring-brand-primary/35'
                                                : 'border-border/80 bg-card hover:border-brand-primary/50',
                                        )}
                                    >
                                        <div className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden bg-muted/40 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:10px_10px] p-2.5 dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)]">
                                            <img
                                                src={item.url}
                                                alt={item.alt_text}
                                                loading="lazy"
                                                className="max-h-full max-w-full object-contain transition-transform group-hover:scale-[1.03]"
                                            />
                                            {isSelected ? (
                                                <span className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-brand-primary text-white shadow-sm">
                                                    <Check className="size-3.5" />
                                                </span>
                                            ) : null}
                                            <span className="absolute bottom-2 left-2 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-semibold text-foreground shadow-xs backdrop-blur-xs">
                                                {formatMediaTypeLabel(
                                                    item.mime_type,
                                                )}
                                            </span>
                                        </div>

                                        <div className="space-y-1 p-2.5">
                                            <p
                                                className="truncate text-xs font-semibold text-foreground"
                                                title={item.original_name}
                                            >
                                                {item.original_name}
                                            </p>
                                            <p className="truncate text-[11px] text-muted-foreground">
                                                {item.alt_text}
                                            </p>
                                            <div className="flex items-center justify-between pt-0.5 text-[10px] text-muted-foreground">
                                                <span className="tabular-nums">
                                                    {formatFileSize(item.size)}
                                                </span>
                                                <AdminStatusBadge
                                                    tone={
                                                        item.is_published
                                                            ? 'ready'
                                                            : item.is_used
                                                              ? 'pending'
                                                              : 'neutral'
                                                    }
                                                    className="px-1.5 py-0 text-[10px]"
                                                >
                                                    #{item.id}
                                                </AdminStatusBadge>
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                {meta.last_page > 1 ? (
                    <div className="flex items-center justify-between border-t border-border/70 pt-3 text-xs text-muted-foreground">
                        <span>
                            {t('admin.media.pagination.pageOf', {
                                current: meta.current_page,
                                last: meta.last_page,
                            })}
                        </span>
                        <div className="flex items-center gap-1.5">
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={loading || page <= 1}
                                onClick={() =>
                                    setPage((prev) => Math.max(1, prev - 1))
                                }
                                className="h-8 rounded-full px-3 text-xs"
                            >
                                <ChevronLeft className="size-3.5" />
                                {t('admin.media.pagination.prev')}
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={loading || page >= meta.last_page}
                                onClick={() =>
                                    setPage((prev) =>
                                        Math.min(meta.last_page, prev + 1),
                                    )
                                }
                                className="h-8 rounded-full px-3 text-xs"
                            >
                                {t('admin.media.pagination.next')}
                                <ChevronRight className="size-3.5" />
                            </Button>
                        </div>
                    </div>
                ) : null}

                <DialogFooter className="flex-col gap-2 border-t border-border/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="truncate text-xs text-muted-foreground">
                        {pendingSelection
                            ? t('admin.media.picker.selectedLabel', {
                                  name: pendingSelection.original_name,
                                  id: pendingSelection.id,
                              })
                            : t('admin.media.picker.noneSelected')}
                    </p>
                    <div className="flex items-center justify-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleCancel}
                            className="rounded-full"
                        >
                            {t('admin.media.picker.cancel')}
                        </Button>
                        <Button
                            type="button"
                            disabled={!pendingSelection}
                            onClick={handleConfirm}
                            className="rounded-full"
                        >
                            {t('admin.media.picker.confirm')}
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
