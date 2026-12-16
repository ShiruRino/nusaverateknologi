import { Head, router } from '@inertiajs/react';
import {
    Archive,
    Check,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Copy,
    Eye,
    Inbox,
    Mail,
    MailOpen,
    PhoneCall,
    RotateCcw,
    Search,
    X,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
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
import { formatEditorDateTime } from '@/lib/page-editor-utils';
import { dashboard } from '@/routes';
import {
    index as inquiriesIndex,
    read as markInquiryRead,
} from '@/routes/admin/inquiries';
import { update as updateInquiryStatus } from '@/routes/admin/inquiries/status';
import type {
    ContactInquiryFilters,
    ContactInquiryItem,
    ContactInquiryStats,
    ContactInquiryStatus,
    ContactInquiryStatusFilter,
    PaginatedContactInquiriesResponse,
} from '@/types';

interface AdminInquiriesProps {
    inquiries: PaginatedContactInquiriesResponse;
    filters: ContactInquiryFilters;
    stats: ContactInquiryStats;
    selectedInquiry: ContactInquiryItem | null;
}

const STATUS_FILTER_OPTIONS: ContactInquiryStatusFilter[] = [
    'all',
    'new',
    'read',
    'contacted',
    'archived',
];

const INQUIRY_STATUSES: ContactInquiryStatus[] = [
    'new',
    'read',
    'contacted',
    'archived',
];

function InquiryStatusBadge({ status }: { status: ContactInquiryStatus }) {
    const { t } = useAdminI18n();

    switch (status) {
        case 'new':
            return (
                <AdminStatusBadge tone="brand">
                    <Mail className="size-3" />
                    {t('admin.inquiries.status.new')}
                </AdminStatusBadge>
            );
        case 'read':
            return (
                <AdminStatusBadge tone="pending">
                    <MailOpen className="size-3" />
                    {t('admin.inquiries.status.read')}
                </AdminStatusBadge>
            );
        case 'contacted':
            return (
                <AdminStatusBadge tone="ready">
                    <PhoneCall className="size-3" />
                    {t('admin.inquiries.status.contacted')}
                </AdminStatusBadge>
            );
        case 'archived':
            return (
                <AdminStatusBadge tone="neutral">
                    <Archive className="size-3" />
                    {t('admin.inquiries.status.archived')}
                </AdminStatusBadge>
            );
    }
}

export default function AdminInquiries({
    inquiries,
    filters,
    stats,
    selectedInquiry,
}: AdminInquiriesProps) {
    const { dateLocale, t } = useAdminI18n();
    const [searchInput, setSearchInput] = useState(filters.search);
    const [isQuerying, setIsQuerying] = useState(false);
    const [activeInquiryId, setActiveInquiryId] = useState<number | null>(
        selectedInquiry?.id ?? null,
    );
    const [archiveTarget, setArchiveTarget] =
        useState<ContactInquiryItem | null>(null);
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
    const [copiedEmailId, setCopiedEmailId] = useState<number | null>(null);
    const autoReadInFlightRef = useRef<number | null>(null);

    useEffect(() => {
        setSearchInput(filters.search);
    }, [filters.search]);

    useEffect(() => {
        if (selectedInquiry) {
            setActiveInquiryId(selectedInquiry.id);
        }
    }, [selectedInquiry]);

    const activeInquiry =
        activeInquiryId !== null
            ? (inquiries.data.find((item) => item.id === activeInquiryId) ??
              (selectedInquiry?.id === activeInquiryId
                  ? selectedInquiry
                  : null))
            : null;

    const visitWithFilters = (
        next: Partial<ContactInquiryFilters> & { page?: number },
    ) => {
        const mergedSearch = next.search ?? filters.search;
        const mergedStatus = next.status ?? filters.status;
        const query: Record<string, string | number> = {};

        if (mergedSearch.trim() !== '') {
            query.search = mergedSearch.trim();
        }

        if (mergedStatus !== 'all') {
            query.status = mergedStatus;
        }

        if (next.page && next.page > 1) {
            query.page = next.page;
        }

        router.get(inquiriesIndex.url(), query, {
            only: ['inquiries', 'filters', 'stats'],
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

    const handleResetFilters = () => {
        setSearchInput('');
        visitWithFilters({ search: '', status: 'all', page: 1 });
    };

    const hasActiveFilters = filters.search !== '' || filters.status !== 'all';

    const handleOpenDetail = (inquiry: ContactInquiryItem) => {
        setActiveInquiryId(inquiry.id);

        if (
            inquiry.status === 'new' &&
            autoReadInFlightRef.current !== inquiry.id
        ) {
            autoReadInFlightRef.current = inquiry.id;
            router.post(
                markInquiryRead.url(inquiry.id),
                {},
                {
                    only: ['inquiries', 'stats', 'selectedInquiry'],
                    preserveState: true,
                    preserveScroll: true,
                    onError: () => {
                        toast.error(t('admin.inquiries.toast.autoReadFailed'));
                    },
                    onFinish: () => {
                        if (autoReadInFlightRef.current === inquiry.id) {
                            autoReadInFlightRef.current = null;
                        }
                    },
                },
            );
        }
    };

    const submitStatusChange = (
        inquiry: ContactInquiryItem,
        nextStatus: ContactInquiryStatus,
    ) => {
        if (isUpdatingStatus || inquiry.status === nextStatus) {
            return;
        }

        router.patch(
            updateInquiryStatus.url(inquiry.id),
            { status: nextStatus },
            {
                only: ['inquiries', 'stats', 'selectedInquiry'],
                preserveState: true,
                preserveScroll: true,
                onStart: () => setIsUpdatingStatus(true),
                onSuccess: () => {
                    toast.success(t('admin.inquiries.toast.statusUpdated'));
                    setArchiveTarget(null);
                },
                onError: () => {
                    toast.error(t('admin.inquiries.toast.statusFailed'));
                },
                onFinish: () => setIsUpdatingStatus(false),
            },
        );
    };

    const handleStatusAction = (
        inquiry: ContactInquiryItem,
        nextStatus: ContactInquiryStatus,
    ) => {
        if (nextStatus === 'archived') {
            setArchiveTarget(inquiry);

            return;
        }

        submitStatusChange(inquiry, nextStatus);
    };

    const handleCopyEmail = async (inquiry: ContactInquiryItem) => {
        try {
            if (!navigator.clipboard) {
                throw new Error('Clipboard unavailable');
            }

            await navigator.clipboard.writeText(inquiry.email);
            setCopiedEmailId(inquiry.id);
            toast.success(t('admin.inquiries.toast.copiedEmail'));
            window.setTimeout(() => {
                setCopiedEmailId((prev) => (prev === inquiry.id ? null : prev));
            }, 2000);
        } catch {
            toast.error(t('admin.inquiries.toast.copyFailed'));
        }
    };

    const statusFilterLabel = (option: ContactInquiryStatusFilter): string => {
        switch (option) {
            case 'all':
                return t('admin.inquiries.filter.all');
            case 'new':
                return t('admin.inquiries.status.new');
            case 'read':
                return t('admin.inquiries.status.read');
            case 'contacted':
                return t('admin.inquiries.status.contacted');
            case 'archived':
                return t('admin.inquiries.status.archived');
        }
    };

    const statusStrips: Array<{
        status: ContactInquiryStatus;
        label: string;
        count: number;
        accent: string;
        caption: string;
    }> = [
        {
            status: 'new',
            label: t('admin.inquiries.strip.new'),
            count: stats.new,
            accent: 'bg-gradient-to-r from-[#083d8e] to-[#3b82f6]',
            caption: t('admin.inquiries.strip.newCaption'),
        },
        {
            status: 'read',
            label: t('admin.inquiries.strip.read'),
            count: stats.read,
            accent: 'bg-gradient-to-r from-amber-500 to-amber-400',
            caption: t('admin.inquiries.strip.readCaption'),
        },
        {
            status: 'contacted',
            label: t('admin.inquiries.strip.contacted'),
            count: stats.contacted,
            accent: 'bg-gradient-to-r from-[#0eb4ad] to-[#2dd4bf]',
            caption: t('admin.inquiries.strip.contactedCaption'),
        },
        {
            status: 'archived',
            label: t('admin.inquiries.strip.archived'),
            count: stats.archived,
            accent: 'bg-gradient-to-r from-slate-500 to-slate-400',
            caption: t('admin.inquiries.strip.archivedCaption'),
        },
    ];

    const headerBadge =
        stats.new > 0
            ? t('admin.inquiries.badge', { count: stats.new })
            : t('admin.inquiries.badgeAllRead', { total: stats.total });

    return (
        <>
            <Head title={t('admin.inquiries.title')} />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title={t('admin.inquiries.title')}
                    description={t('admin.inquiries.description')}
                    statusLabel={headerBadge}
                    statusTone={stats.new > 0 ? 'pending' : 'ready'}
                />

                {/* Status overview strips */}
                <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {statusStrips.map((strip) => {
                        const isSelected = filters.status === strip.status;

                        return (
                            <button
                                key={strip.status}
                                type="button"
                                data-test={`inquiries-strip-${strip.status}`}
                                onClick={() =>
                                    visitWithFilters({
                                        status: isSelected
                                            ? 'all'
                                            : strip.status,
                                        page: 1,
                                    })
                                }
                                className={`overflow-hidden rounded-[20px] border text-left transition-all focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:outline-none ${
                                    isSelected
                                        ? 'border-brand-primary ring-2 ring-brand-primary/25'
                                        : 'border-border/80 hover:border-brand-primary/50'
                                } bg-card shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none`}
                            >
                                <div
                                    className={`px-4 py-2.5 text-xs font-semibold tracking-wide text-white ${strip.accent}`}
                                >
                                    {strip.label}
                                </div>
                                <div className="flex items-baseline justify-between gap-2 p-4">
                                    <span
                                        data-test={`inquiries-stat-${strip.status}`}
                                        className="text-2xl font-bold text-foreground tabular-nums"
                                    >
                                        {strip.count}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        {strip.caption}
                                    </span>
                                </div>
                            </button>
                        );
                    })}
                </section>

                {/* Main inbox card */}
                <section className="overflow-hidden rounded-[20px] border border-border/80 bg-card shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none">
                    {/* Search & filter controls */}
                    <div className="flex flex-col gap-3 border-b border-border/70 p-4 sm:p-5">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <form
                                role="search"
                                aria-label={t(
                                    'admin.inquiries.searchFormLabel',
                                )}
                                onSubmit={handleSearchSubmit}
                                className="flex w-full max-w-lg items-center gap-2"
                            >
                                <div className="relative flex-1">
                                    <Search
                                        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                                        aria-hidden="true"
                                    />
                                    <Input
                                        type="text"
                                        inputMode="search"
                                        maxLength={100}
                                        value={searchInput}
                                        onChange={(event) =>
                                            setSearchInput(event.target.value)
                                        }
                                        placeholder={t(
                                            'admin.inquiries.searchPlaceholder',
                                        )}
                                        aria-label={t(
                                            'admin.inquiries.searchPlaceholder',
                                        )}
                                        data-test="inquiries-search-input"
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
                                                'admin.inquiries.searchClear',
                                            )}
                                            title={t(
                                                'admin.inquiries.searchClear',
                                            )}
                                            data-test="inquiries-search-clear"
                                            className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:outline-none"
                                        >
                                            <X className="size-3.5" />
                                        </button>
                                    ) : null}
                                </div>
                                <Button
                                    type="submit"
                                    disabled={isQuerying}
                                    data-test="inquiries-search-submit"
                                    className="h-10 shrink-0 rounded-full px-4 text-xs font-semibold"
                                >
                                    <Search className="size-3.5" />
                                    {t('admin.inquiries.searchSubmit')}
                                </Button>
                            </form>

                            <div className="flex flex-wrap items-center gap-2">
                                {hasActiveFilters ? (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={handleResetFilters}
                                        data-test="inquiries-reset-filters"
                                        className="h-9 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground"
                                    >
                                        <RotateCcw className="size-3.5" />
                                        {t('admin.inquiries.filter.reset')}
                                    </Button>
                                ) : null}
                            </div>
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div
                                className="flex flex-wrap items-center gap-1.5"
                                role="group"
                                aria-label={t('admin.inquiries.filter.label')}
                            >
                                {STATUS_FILTER_OPTIONS.map((option) => {
                                    const active = filters.status === option;

                                    return (
                                        <Button
                                            key={option}
                                            type="button"
                                            size="sm"
                                            variant={
                                                active ? 'default' : 'outline'
                                            }
                                            data-test={`inquiries-filter-${option}`}
                                            onClick={() =>
                                                visitWithFilters({
                                                    status: option,
                                                    page: 1,
                                                })
                                            }
                                            className="h-8 rounded-full px-3 text-xs"
                                        >
                                            {statusFilterLabel(option)}
                                        </Button>
                                    );
                                })}
                            </div>

                            <p className="text-xs text-muted-foreground tabular-nums">
                                {inquiries.total > 0 &&
                                inquiries.from !== null &&
                                inquiries.to !== null
                                    ? t('admin.inquiries.countSummary', {
                                          from: inquiries.from,
                                          to: inquiries.to,
                                          total: inquiries.total,
                                      })
                                    : t('admin.inquiries.countZero')}
                            </p>
                        </div>
                    </div>

                    {/* Listing body */}
                    <div aria-busy={isQuerying}>
                        {isQuerying ? (
                            <div className="divide-y divide-border/65 p-4 sm:p-5">
                                {Array.from({ length: 5 }).map((_, index) => (
                                    <div
                                        key={index}
                                        className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                                    >
                                        <div className="space-y-2">
                                            <Skeleton className="h-4 w-40" />
                                            <Skeleton className="h-3 w-56" />
                                        </div>
                                        <Skeleton className="h-6 w-20 rounded-full" />
                                        <Skeleton className="h-8 w-24 rounded-full" />
                                    </div>
                                ))}
                            </div>
                        ) : inquiries.data.length === 0 ? (
                            <div className="p-5">
                                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 bg-muted/20 px-6 py-14 text-center">
                                    <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-primary/14 text-brand-secondary dark:text-brand-primary">
                                        <Inbox className="size-6" />
                                    </span>
                                    <h2 className="mt-4 text-base font-semibold text-foreground">
                                        {hasActiveFilters
                                            ? t(
                                                  'admin.inquiries.emptyFilteredTitle',
                                              )
                                            : t('admin.inquiries.emptyTitle')}
                                    </h2>
                                    <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
                                        {hasActiveFilters
                                            ? t(
                                                  'admin.inquiries.emptyFilteredDesc',
                                              )
                                            : t('admin.inquiries.emptyDesc')}
                                    </p>
                                    {hasActiveFilters ? (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={handleResetFilters}
                                            className="mt-4 rounded-full"
                                        >
                                            <RotateCcw className="size-3.5" />
                                            {t('admin.inquiries.filter.reset')}
                                        </Button>
                                    ) : null}
                                </div>
                            </div>
                        ) : (
                            <>
                                {/* Desktop table */}
                                <div className="hidden overflow-x-auto md:block">
                                    <table className="w-full text-left text-sm">
                                        <thead>
                                            <tr className="border-b border-border/70 bg-muted/20 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                                <th className="px-5 py-3.5">
                                                    {t(
                                                        'admin.inquiries.col.sender',
                                                    )}
                                                </th>
                                                <th className="px-4 py-3.5">
                                                    {t(
                                                        'admin.inquiries.col.message',
                                                    )}
                                                </th>
                                                <th className="px-4 py-3.5">
                                                    {t(
                                                        'admin.inquiries.col.status',
                                                    )}
                                                </th>
                                                <th className="px-4 py-3.5">
                                                    {t(
                                                        'admin.inquiries.col.received',
                                                    )}
                                                </th>
                                                <th className="px-5 py-3.5 text-right">
                                                    {t(
                                                        'admin.inquiries.col.actions',
                                                    )}
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border/70">
                                            {inquiries.data.map((item) => (
                                                <tr
                                                    key={item.id}
                                                    data-test={`inquiry-row-${item.id}`}
                                                    className={`transition-colors hover:bg-muted/30 ${
                                                        item.status === 'new'
                                                            ? 'bg-brand-primary/[0.03]'
                                                            : ''
                                                    }`}
                                                >
                                                    <td className="max-w-[220px] px-5 py-4 align-top">
                                                        <p className="font-semibold break-words text-foreground">
                                                            {item.name}
                                                        </p>
                                                        <p className="mt-0.5 text-xs break-all text-muted-foreground">
                                                            {item.email}
                                                        </p>
                                                    </td>
                                                    <td className="max-w-[360px] px-4 py-4 align-top">
                                                        <p className="line-clamp-2 text-xs leading-relaxed break-words text-foreground/85">
                                                            {
                                                                item.message_excerpt
                                                            }
                                                        </p>
                                                    </td>
                                                    <td className="px-4 py-4 align-top whitespace-nowrap">
                                                        <InquiryStatusBadge
                                                            status={item.status}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-4 align-top text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                                                        {formatEditorDateTime(
                                                            item.created_at,
                                                            dateLocale,
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-4 text-right align-top whitespace-nowrap">
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            data-test={`inquiry-view-${item.id}`}
                                                            onClick={() =>
                                                                handleOpenDetail(
                                                                    item,
                                                                )
                                                            }
                                                            className="h-8 rounded-full px-3 text-xs"
                                                        >
                                                            <Eye className="size-3.5" />
                                                            {t(
                                                                'admin.inquiries.action.viewDetail',
                                                            )}
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Mobile cards */}
                                <div className="divide-y divide-border/70 md:hidden">
                                    {inquiries.data.map((item) => (
                                        <article
                                            key={item.id}
                                            data-test={`inquiry-card-${item.id}`}
                                            className={`space-y-3 p-4 ${
                                                item.status === 'new'
                                                    ? 'bg-brand-primary/[0.03]'
                                                    : ''
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <p className="font-semibold break-words text-foreground">
                                                        {item.name}
                                                    </p>
                                                    <p className="text-xs break-all text-muted-foreground">
                                                        {item.email}
                                                    </p>
                                                </div>
                                                <InquiryStatusBadge
                                                    status={item.status}
                                                />
                                            </div>
                                            <p className="line-clamp-3 text-xs leading-relaxed break-words text-foreground/85">
                                                {item.message_excerpt}
                                            </p>
                                            <div className="flex items-center justify-between gap-2 pt-1">
                                                <span className="text-[11px] text-muted-foreground tabular-nums">
                                                    {formatEditorDateTime(
                                                        item.created_at,
                                                        dateLocale,
                                                    )}
                                                </span>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    data-test={`inquiry-view-mobile-${item.id}`}
                                                    onClick={() =>
                                                        handleOpenDetail(item)
                                                    }
                                                    className="h-8 rounded-full px-3 text-xs"
                                                >
                                                    <Eye className="size-3.5" />
                                                    {t(
                                                        'admin.inquiries.action.viewDetail',
                                                    )}
                                                </Button>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>

                    {/* Pagination */}
                    {inquiries.last_page > 1 ? (
                        <div className="flex items-center justify-between gap-3 border-t border-border/70 px-4 py-3.5 sm:px-5">
                            <span className="text-xs text-muted-foreground tabular-nums">
                                {t('admin.inquiries.pagination.pageOf', {
                                    current: inquiries.current_page,
                                    last: inquiries.last_page,
                                })}
                            </span>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={
                                        isQuerying ||
                                        inquiries.current_page <= 1
                                    }
                                    data-test="inquiries-page-prev"
                                    onClick={() =>
                                        visitWithFilters({
                                            page: inquiries.current_page - 1,
                                        })
                                    }
                                    className="h-8 rounded-full px-3 text-xs"
                                >
                                    <ChevronLeft className="size-3.5" />
                                    {t('admin.inquiries.pagination.prev')}
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={
                                        isQuerying ||
                                        inquiries.current_page >=
                                            inquiries.last_page
                                    }
                                    data-test="inquiries-page-next"
                                    onClick={() =>
                                        visitWithFilters({
                                            page: inquiries.current_page + 1,
                                        })
                                    }
                                    className="h-8 rounded-full px-3 text-xs"
                                >
                                    {t('admin.inquiries.pagination.next')}
                                    <ChevronRight className="size-3.5" />
                                </Button>
                            </div>
                        </div>
                    ) : null}
                </section>
            </div>

            {/* Inquiry Detail Dialog */}
            <Dialog
                open={activeInquiry !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setActiveInquiryId(null);
                    }
                }}
            >
                <DialogContent
                    data-test="inquiry-detail-dialog"
                    className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"
                >
                    {activeInquiry ? (
                        <>
                            <DialogHeader>
                                <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
                                    <DialogTitle>
                                        {t('admin.inquiries.detail.title')}
                                    </DialogTitle>
                                    <InquiryStatusBadge
                                        status={activeInquiry.status}
                                    />
                                </div>
                                <DialogDescription>
                                    {t('admin.inquiries.detail.description')}
                                </DialogDescription>
                            </DialogHeader>

                            <div className="space-y-4">
                                <div className="grid gap-3 rounded-2xl border border-border/80 bg-muted/25 p-4 sm:grid-cols-2">
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                            {t(
                                                'admin.inquiries.detail.senderLabel',
                                            )}
                                        </p>
                                        <p
                                            data-test="inquiry-detail-name"
                                            className="mt-1 text-sm font-semibold break-words text-foreground"
                                        >
                                            {activeInquiry.name}
                                        </p>
                                    </div>

                                    <div className="min-w-0">
                                        <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                            {t(
                                                'admin.inquiries.detail.emailLabel',
                                            )}
                                        </p>
                                        <div className="mt-1 flex flex-wrap items-center gap-2">
                                            <span
                                                data-test="inquiry-detail-email"
                                                className="text-sm break-all text-foreground"
                                            >
                                                {activeInquiry.email}
                                            </span>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                data-test="inquiry-copy-email"
                                                onClick={() =>
                                                    handleCopyEmail(
                                                        activeInquiry,
                                                    )
                                                }
                                                className="h-7 rounded-full px-2.5 text-[11px]"
                                            >
                                                {copiedEmailId ===
                                                activeInquiry.id ? (
                                                    <Check className="size-3 text-emerald-500" />
                                                ) : (
                                                    <Copy className="size-3" />
                                                )}
                                                {t(
                                                    'admin.inquiries.action.copyEmail',
                                                )}
                                            </Button>
                                        </div>
                                    </div>

                                    <div>
                                        <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                            {t(
                                                'admin.inquiries.detail.receivedLabel',
                                            )}
                                        </p>
                                        <p className="mt-1 text-xs text-foreground tabular-nums">
                                            {formatEditorDateTime(
                                                activeInquiry.created_at,
                                                dateLocale,
                                            )}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                            {t(
                                                'admin.inquiries.detail.updatedLabel',
                                            )}
                                        </p>
                                        <p className="mt-1 text-xs text-foreground tabular-nums">
                                            {formatEditorDateTime(
                                                activeInquiry.updated_at,
                                                dateLocale,
                                            )}
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <p className="mb-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                        {t(
                                            'admin.inquiries.detail.messageLabel',
                                        )}
                                    </p>
                                    <div
                                        data-test="inquiry-detail-message"
                                        className="max-h-72 overflow-y-auto rounded-2xl border border-border/80 bg-background p-4 text-sm leading-relaxed break-words whitespace-pre-wrap text-foreground"
                                    >
                                        {activeInquiry.message}
                                    </div>
                                </div>

                                <div className="space-y-2 rounded-2xl border border-border/80 bg-muted/15 p-4">
                                    <p className="text-xs font-semibold text-foreground">
                                        {t(
                                            'admin.inquiries.detail.statusSection',
                                        )}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {INQUIRY_STATUSES.map(
                                            (statusOption) => {
                                                const isCurrent =
                                                    activeInquiry.status ===
                                                    statusOption;

                                                return (
                                                    <Button
                                                        key={statusOption}
                                                        type="button"
                                                        size="sm"
                                                        variant={
                                                            isCurrent
                                                                ? 'default'
                                                                : 'outline'
                                                        }
                                                        disabled={
                                                            isCurrent ||
                                                            isUpdatingStatus
                                                        }
                                                        data-test={`inquiry-set-status-${statusOption}`}
                                                        onClick={() =>
                                                            handleStatusAction(
                                                                activeInquiry,
                                                                statusOption,
                                                            )
                                                        }
                                                        className="h-8 rounded-full px-3 text-xs"
                                                    >
                                                        {isCurrent ? (
                                                            <CheckCircle2 className="size-3.5" />
                                                        ) : null}
                                                        {statusFilterLabel(
                                                            statusOption,
                                                        )}
                                                    </Button>
                                                );
                                            },
                                        )}
                                    </div>
                                </div>
                            </div>

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setActiveInquiryId(null)}
                                    className="rounded-full"
                                >
                                    {t('admin.inquiries.detail.close')}
                                </Button>
                            </DialogFooter>
                        </>
                    ) : null}
                </DialogContent>
            </Dialog>

            {/* Archive Confirmation Dialog */}
            <Dialog
                open={archiveTarget !== null}
                onOpenChange={(open) => {
                    if (!open && !isUpdatingStatus) {
                        setArchiveTarget(null);
                    }
                }}
            >
                <DialogContent data-test="inquiry-archive-dialog">
                    <DialogHeader>
                        <DialogTitle>
                            {t('admin.inquiries.archiveDialog.title')}
                        </DialogTitle>
                        <DialogDescription>
                            {archiveTarget
                                ? t('admin.inquiries.archiveDialog.desc', {
                                      name: archiveTarget.name,
                                      email: archiveTarget.email,
                                  })
                                : ''}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={isUpdatingStatus}
                            onClick={() => setArchiveTarget(null)}
                            className="rounded-full"
                        >
                            {t('admin.inquiries.archiveDialog.cancel')}
                        </Button>
                        <Button
                            type="button"
                            disabled={isUpdatingStatus}
                            data-test="inquiry-archive-confirm"
                            onClick={() => {
                                if (archiveTarget) {
                                    submitStatusChange(
                                        archiveTarget,
                                        'archived',
                                    );
                                }
                            }}
                            className="rounded-full"
                        >
                            {isUpdatingStatus
                                ? t('admin.inquiries.detail.updating')
                                : t('admin.inquiries.archiveDialog.confirm')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

AdminInquiries.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            titleKey: 'nav.dashboard' as const,
            href: dashboard(),
        },
        {
            title: 'Contact Inquiries',
            titleKey: 'nav.inquiries' as const,
            href: inquiriesIndex(),
        },
    ],
};
