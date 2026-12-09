import { Head, router } from '@inertiajs/react';
import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Eye,
    FileCheck2,
    FolderOpen,
    Globe,
    Image,
    ImagePlus,
    LayoutGrid,
    Lock,
    RotateCcw,
    Search,
    ShieldCheck,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminStatCard } from '@/components/admin/admin-stat-card';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import { MediaDeleteDialog } from '@/components/admin/media-delete-dialog';
import { MediaPickerDialog } from '@/components/admin/media-picker-dialog';
import { MediaPreviewDialog } from '@/components/admin/media-preview-dialog';
import { MediaUploadDialog } from '@/components/admin/media-upload-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdminI18n } from '@/lib/admin-i18n';
import {
    formatDocumentKeyLabel,
    formatFileSize,
    formatMediaTypeLabel,
} from '@/lib/media-utils';
import { dashboard } from '@/routes';
import { index as mediaIndex } from '@/routes/admin/media';
import type {
    MediaItem,
    MediaLibraryConstraints,
    MediaLibraryFilters,
    MediaLibraryStats,
    MediaPickerItem,
    MediaTypeFilter,
    MediaUsageFilter,
    PaginatedMediaResponse,
} from '@/types';

interface AdminMediaProps {
    media: PaginatedMediaResponse;
    filters: MediaLibraryFilters;
    stats: MediaLibraryStats;
    constraints: MediaLibraryConstraints;
}

const USAGE_FILTER_OPTIONS: MediaUsageFilter[] = [
    'all',
    'used',
    'unused',
    'published',
    'draft_only',
];

const TYPE_FILTER_OPTIONS: MediaTypeFilter[] = [
    'all',
    'png',
    'jpeg',
    'webp',
    'svg',
];

export default function AdminMedia({
    media,
    filters,
    stats,
    constraints,
}: AdminMediaProps) {
    const { locale, t } = useAdminI18n();
    const [searchInput, setSearchInput] = useState(filters.search);
    const [isQuerying, setIsQuerying] = useState(false);
    const [uploadOpen, setUploadOpen] = useState(false);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [previewMediaId, setPreviewMediaId] = useState<number | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<MediaItem | null>(null);

    const previewMedia =
        previewMediaId !== null
            ? (media.data.find((item) => item.id === previewMediaId) ?? null)
            : null;

    useEffect(() => {
        setSearchInput(filters.search);
    }, [filters.search]);

    const visitWithFilters = (
        next: Partial<MediaLibraryFilters> & { page?: number },
    ) => {
        const mergedSearch = next.search ?? filters.search;
        const mergedType = next.type ?? filters.type;
        const mergedUsage = next.usage ?? filters.usage;
        const query: Record<string, string | number> = {};

        if (mergedSearch.trim() !== '') {
            query.search = mergedSearch.trim();
        }
        if (mergedType !== 'all') {
            query.type = mergedType;
        }
        if (mergedUsage !== 'all') {
            query.usage = mergedUsage;
        }
        if (next.page && next.page > 1) {
            query.page = next.page;
        }

        router.get(mediaIndex.url(), query, {
            only: ['media', 'filters', 'stats'],
            preserveState: true,
            preserveScroll: true,
            replace: true,
            onStart: () => setIsQuerying(true),
            onFinish: () => setIsQuerying(false),
        });
    };

    const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const trimmed = searchInput.trim();
        setSearchInput(trimmed);
        visitWithFilters({ search: trimmed, page: 1 });
    };

    const handleClearSearch = () => {
        setSearchInput('');

        if (filters.search !== '') {
            visitWithFilters({ search: '', page: 1 });
        }
    };

    const hasActiveFilters =
        filters.search !== '' ||
        filters.type !== 'all' ||
        filters.usage !== 'all';

    const handleResetFilters = () => {
        setSearchInput('');
        visitWithFilters({ search: '', type: 'all', usage: 'all', page: 1 });
    };

    const handlePickerSelect = (selected: MediaPickerItem) => {
        toast.success(
            t('admin.media.picker.selectedToast', {
                id: selected.id,
                name: selected.original_name,
            }),
        );

        const matchingOnPage = media.data.find(
            (item) => item.id === selected.id,
        );

        if (matchingOnPage) {
            setPreviewMediaId(matchingOnPage.id);
        }
    };

    const usageFilterLabel = (option: MediaUsageFilter): string => {
        switch (option) {
            case 'used':
                return t('admin.media.filter.used');
            case 'unused':
                return t('admin.media.filter.unused');
            case 'published':
                return t('admin.media.filter.published');
            case 'draft_only':
                return t('admin.media.filter.draftOnly');
            default:
                return t('admin.media.filter.allUsage');
        }
    };

    return (
        <>
            <Head title={t('admin.media.title')} />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title={t('admin.media.title')}
                    description={t('admin.media.description')}
                    statusLabel={t('admin.media.badge')}
                    statusTone="ready"
                    actions={
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setPickerOpen(true)}
                                className="h-10 rounded-full px-4 text-xs font-semibold"
                            >
                                <LayoutGrid className="size-3.5" />
                                {t('admin.media.pickerAction')}
                            </Button>
                            <Button
                                type="button"
                                onClick={() => setUploadOpen(true)}
                                className="h-10 rounded-full px-4 text-xs font-semibold"
                            >
                                <Upload className="size-3.5" />
                                {t('admin.media.uploadAction')}
                            </Button>
                        </>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <AdminStatCard
                        label={t('admin.media.stats.total')}
                        value={stats.total}
                        caption={t('admin.media.stats.totalCaption')}
                        icon={Image}
                        featured
                    />
                    <AdminStatCard
                        label={t('admin.media.stats.used')}
                        value={stats.used}
                        caption={t('admin.media.stats.usedCaption')}
                        badgeLabel={t('admin.media.filter.used')}
                        badgeTone="brand"
                        icon={FileCheck2}
                    />
                    <AdminStatCard
                        label={t('admin.media.stats.unused')}
                        value={stats.unused}
                        caption={t('admin.media.stats.unusedCaption')}
                        badgeLabel={t('admin.media.filter.unused')}
                        badgeTone="neutral"
                        icon={FolderOpen}
                    />
                    <AdminStatCard
                        label={t('admin.media.stats.published')}
                        value={stats.published}
                        caption={t('admin.media.stats.publishedCaption')}
                        badgeLabel={t('admin.media.status.published')}
                        badgeTone="ready"
                        icon={Globe}
                    />
                </div>

                <div className="flex items-start gap-3 rounded-[20px] border border-brand-primary/25 bg-accent/60 p-4 dark:bg-accent/40">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-secondary dark:text-brand-primary">
                        <ShieldCheck className="size-4" />
                    </span>
                    <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-foreground">
                            {t('admin.media.policyTitle')}
                        </p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                            {t('admin.media.policyPrefix')}
                            <code className="rounded bg-background/80 px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                                GET /media/&#123;media&#125;
                            </code>
                            {t('admin.media.policySuffix')}
                        </p>
                    </div>
                </div>

                <section className="overflow-hidden rounded-[20px] border border-border/80 bg-card shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none">
                    <div className="flex flex-col gap-3 border-b border-border/70 p-4 sm:p-5">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <form
                                role="search"
                                aria-label={t('admin.media.searchFormLabel')}
                                onSubmit={handleSearchSubmit}
                                className="flex w-full flex-1 items-center gap-2 lg:max-w-lg"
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
                                            'admin.media.searchPlaceholder',
                                        )}
                                        aria-label={t(
                                            'admin.media.searchPlaceholder',
                                        )}
                                        className={
                                            searchInput !== '' ||
                                            filters.search !== ''
                                                ? 'h-10 rounded-full pr-9 pl-9'
                                                : 'h-10 rounded-full pl-9'
                                        }
                                    />
                                    {searchInput !== '' ||
                                    filters.search !== '' ? (
                                        <button
                                            type="button"
                                            onClick={handleClearSearch}
                                            aria-label={t(
                                                'admin.media.searchClear',
                                            )}
                                            title={t('admin.media.searchClear')}
                                            className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:outline-none"
                                        >
                                            <X className="size-3.5" />
                                        </button>
                                    ) : null}
                                </div>
                                <Button
                                    type="submit"
                                    disabled={isQuerying}
                                    className="h-10 shrink-0 rounded-full px-4 text-xs font-semibold"
                                >
                                    <Search className="size-3.5" />
                                    {t('admin.media.searchSubmit')}
                                </Button>
                            </form>

                            <div className="flex flex-wrap items-center gap-2">
                                <Select
                                    value={filters.type}
                                    onValueChange={(value) =>
                                        visitWithFilters({
                                            type: value as MediaTypeFilter,
                                            page: 1,
                                        })
                                    }
                                >
                                    <SelectTrigger
                                        aria-label={t(
                                            'admin.media.filter.typeLabel',
                                        )}
                                        className="h-10 w-[150px] rounded-full text-xs"
                                    >
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {TYPE_FILTER_OPTIONS.map((option) => (
                                            <SelectItem
                                                key={option}
                                                value={option}
                                            >
                                                {option === 'all'
                                                    ? t(
                                                          'admin.media.filter.allTypes',
                                                      )
                                                    : option.toUpperCase()}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                {hasActiveFilters ? (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={handleResetFilters}
                                        className="h-10 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground"
                                    >
                                        <RotateCcw className="size-3.5" />
                                        {t('admin.media.filter.reset')}
                                    </Button>
                                ) : null}
                            </div>
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div
                                className="flex flex-wrap items-center gap-1.5"
                                role="group"
                                aria-label={t('admin.media.filter.usageLabel')}
                            >
                                {USAGE_FILTER_OPTIONS.map((option) => {
                                    const active = filters.usage === option;

                                    return (
                                        <Button
                                            key={option}
                                            type="button"
                                            size="sm"
                                            variant={
                                                active ? 'default' : 'outline'
                                            }
                                            onClick={() =>
                                                visitWithFilters({
                                                    usage: option,
                                                    page: 1,
                                                })
                                            }
                                            className="h-8 rounded-full px-3 text-xs"
                                        >
                                            {usageFilterLabel(option)}
                                        </Button>
                                    );
                                })}
                            </div>

                            <p className="text-xs text-muted-foreground tabular-nums">
                                {media.total > 0 &&
                                media.from !== null &&
                                media.to !== null
                                    ? t('admin.media.countSummary', {
                                          from: media.from,
                                          to: media.to,
                                          total: media.total,
                                      })
                                    : t('admin.media.countZero')}
                            </p>
                        </div>
                    </div>

                    <div className="p-4 sm:p-5" aria-busy={isQuerying}>
                        {isQuerying ? (
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                {Array.from({ length: 8 }).map((_, index) => (
                                    <div
                                        key={index}
                                        className="overflow-hidden rounded-[20px] border border-border/80 bg-card"
                                    >
                                        <Skeleton className="aspect-[16/10] w-full rounded-none" />
                                        <div className="space-y-2 p-4">
                                            <Skeleton className="h-4 w-3/4" />
                                            <Skeleton className="h-3 w-full" />
                                            <Skeleton className="h-3 w-1/2" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : media.data.length === 0 ? (
                            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 bg-muted/20 px-6 py-14 text-center">
                                <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-primary/14 text-brand-secondary dark:text-brand-primary">
                                    <ImagePlus className="size-6" />
                                </span>
                                <h2 className="mt-4 text-base font-semibold text-foreground">
                                    {hasActiveFilters
                                        ? t('admin.media.emptyFilteredTitle')
                                        : t('admin.media.emptyTitle')}
                                </h2>
                                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
                                    {hasActiveFilters
                                        ? t('admin.media.emptyFilteredDesc')
                                        : t('admin.media.emptyDesc')}
                                </p>
                                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                                    {hasActiveFilters ? (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={handleResetFilters}
                                            className="rounded-full"
                                        >
                                            <RotateCcw className="size-3.5" />
                                            {t('admin.media.filter.reset')}
                                        </Button>
                                    ) : null}
                                    <Button
                                        type="button"
                                        onClick={() => setUploadOpen(true)}
                                        className="rounded-full"
                                    >
                                        <Upload className="size-3.5" />
                                        {t('admin.media.uploadAction')}
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                {media.data.map((item) => {
                                    const statusTone = item.is_published
                                        ? 'ready'
                                        : item.is_draft_only
                                          ? 'pending'
                                          : 'neutral';
                                    const statusText = item.is_published
                                        ? t('admin.media.status.published')
                                        : item.is_draft_only
                                          ? t('admin.media.status.draftOnly')
                                          : t('admin.media.status.unused');

                                    return (
                                        <article
                                            key={item.id}
                                            className="group flex flex-col overflow-hidden rounded-[20px] border border-border/80 bg-card transition-all hover:border-brand-primary/45 hover:shadow-[0_8px_24px_-12px_rgba(15,23,42,0.18)] dark:hover:shadow-none"
                                        >
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPreviewMediaId(item.id)
                                                }
                                                className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden border-b border-border/60 bg-muted/40 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:12px_12px] p-4 focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:outline-none dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)]"
                                            >
                                                <img
                                                    src={item.url}
                                                    alt={item.alt_text}
                                                    loading="lazy"
                                                    className="max-h-full max-w-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                                                />
                                                <span className="absolute top-2.5 left-2.5 rounded-full bg-background/90 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-foreground shadow-xs backdrop-blur-xs">
                                                    {formatMediaTypeLabel(
                                                        item.mime_type,
                                                    )}
                                                </span>
                                                <AdminStatusBadge
                                                    tone={statusTone}
                                                    className="absolute top-2.5 right-2.5 bg-background/90 text-[10px] backdrop-blur-xs"
                                                >
                                                    {item.is_published ? (
                                                        <CheckCircle2 className="size-3" />
                                                    ) : item.is_used ? (
                                                        <Lock className="size-3" />
                                                    ) : null}
                                                    {statusText}
                                                </AdminStatusBadge>
                                            </button>

                                            <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                                                <div className="space-y-1">
                                                    <p
                                                        className="truncate text-sm font-semibold text-foreground"
                                                        title={
                                                            item.original_name
                                                        }
                                                    >
                                                        {item.original_name}
                                                    </p>
                                                    <p
                                                        className="line-clamp-2 text-xs text-muted-foreground"
                                                        title={item.alt_text}
                                                    >
                                                        {item.alt_text}
                                                    </p>
                                                </div>

                                                <div className="space-y-2.5">
                                                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                                                        <span className="font-medium tabular-nums">
                                                            {formatFileSize(
                                                                item.size,
                                                            )}
                                                        </span>
                                                        <span>
                                                            {item.is_used
                                                                ? t(
                                                                      'admin.media.usageCount',
                                                                      {
                                                                          count: item.usage_count,
                                                                      },
                                                                  )
                                                                : t(
                                                                      'admin.media.noUsage',
                                                                  )}
                                                        </span>
                                                    </div>

                                                    {item.usages.length > 0 ? (
                                                        <div className="flex flex-wrap gap-1">
                                                            {item.usages
                                                                .slice(0, 2)
                                                                .map(
                                                                    (usage) => (
                                                                        <span
                                                                            key={`${usage.document_key}-${usage.state}`}
                                                                            className="rounded-md bg-muted/80 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                                                                        >
                                                                            {formatDocumentKeyLabel(
                                                                                usage.document_key,
                                                                                locale,
                                                                            )}{' '}
                                                                            ·{' '}
                                                                            {usage.state ===
                                                                            'published'
                                                                                ? t(
                                                                                      'admin.media.state.published',
                                                                                  )
                                                                                : t(
                                                                                      'admin.media.state.draft',
                                                                                  )}
                                                                        </span>
                                                                    ),
                                                                )}
                                                            {item.usages
                                                                .length > 2 ? (
                                                                <span className="rounded-md bg-muted/80 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                                                    +
                                                                    {item.usages
                                                                        .length -
                                                                        2}
                                                                </span>
                                                            ) : null}
                                                        </div>
                                                    ) : null}

                                                    <div className="flex items-center gap-2 border-t border-border/65 pt-2.5">
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() =>
                                                                setPreviewMediaId(
                                                                    item.id,
                                                                )
                                                            }
                                                            className="h-8 flex-1 rounded-full text-xs"
                                                        >
                                                            <Eye className="size-3.5" />
                                                            {t(
                                                                'admin.media.card.preview',
                                                            )}
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="ghost"
                                                            disabled={
                                                                item.is_used
                                                            }
                                                            onClick={() =>
                                                                setDeleteTarget(
                                                                    item,
                                                                )
                                                            }
                                                            aria-label={t(
                                                                'admin.media.card.delete',
                                                            )}
                                                            title={
                                                                item.is_used
                                                                    ? t(
                                                                          'admin.media.card.deleteBlockedHint',
                                                                      )
                                                                    : t(
                                                                          'admin.media.card.delete',
                                                                      )
                                                            }
                                                            className="size-8 shrink-0 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {media.last_page > 1 ? (
                        <div className="flex flex-col items-center justify-between gap-3 border-t border-border/70 px-4 py-3.5 sm:flex-row sm:px-5">
                            <p className="text-xs text-muted-foreground tabular-nums">
                                {t('admin.media.pagination.pageOf', {
                                    current: media.current_page,
                                    last: media.last_page,
                                })}
                            </p>

                            <div className="flex items-center gap-1.5">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={
                                        isQuerying || media.current_page <= 1
                                    }
                                    onClick={() =>
                                        visitWithFilters({
                                            page: media.current_page - 1,
                                        })
                                    }
                                    className="h-8 rounded-full px-3 text-xs"
                                >
                                    <ChevronLeft className="size-3.5" />
                                    {t('admin.media.pagination.prev')}
                                </Button>

                                {Array.from(
                                    { length: media.last_page },
                                    (_, index) => index + 1,
                                ).map((pageNum) => (
                                    <Button
                                        key={pageNum}
                                        type="button"
                                        size="sm"
                                        variant={
                                            pageNum === media.current_page
                                                ? 'default'
                                                : 'outline'
                                        }
                                        disabled={isQuerying}
                                        onClick={() =>
                                            visitWithFilters({ page: pageNum })
                                        }
                                        className="hidden h-8 min-w-8 rounded-full px-2.5 text-xs tabular-nums sm:inline-flex"
                                    >
                                        {pageNum}
                                    </Button>
                                ))}

                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={
                                        isQuerying ||
                                        media.current_page >= media.last_page
                                    }
                                    onClick={() =>
                                        visitWithFilters({
                                            page: media.current_page + 1,
                                        })
                                    }
                                    className="h-8 rounded-full px-3 text-xs"
                                >
                                    {t('admin.media.pagination.next')}
                                    <ChevronRight className="size-3.5" />
                                </Button>
                            </div>
                        </div>
                    ) : null}
                </section>
            </div>

            <MediaUploadDialog
                open={uploadOpen}
                onOpenChange={setUploadOpen}
                maxUploadKb={constraints.max_upload_kb}
            />

            <MediaPreviewDialog
                media={previewMedia}
                open={previewMedia !== null}
                onOpenChange={(nextOpen) => {
                    if (!nextOpen) {
                        setPreviewMediaId(null);
                    }
                }}
                onRequestDelete={(item) => {
                    setPreviewMediaId(null);
                    setDeleteTarget(item);
                }}
            />

            <MediaDeleteDialog
                media={deleteTarget}
                open={deleteTarget !== null}
                onOpenChange={(nextOpen) => {
                    if (!nextOpen) {
                        setDeleteTarget(null);
                    }
                }}
            />

            <MediaPickerDialog
                open={pickerOpen}
                onOpenChange={setPickerOpen}
                selectedMediaId={previewMediaId}
                onSelect={handlePickerSelect}
            />
        </>
    );
}

AdminMedia.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            titleKey: 'nav.dashboard' as const,
            href: dashboard(),
        },
        {
            title: 'Media Library',
            titleKey: 'nav.media' as const,
            href: mediaIndex(),
        },
    ],
};
