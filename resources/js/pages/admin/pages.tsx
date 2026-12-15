import { Head, Link } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowRight,
    CheckCircle2,
    Clock,
    ExternalLink,
    Eye,
    FileEdit,
    Globe,
    Layers,
    Lock,
    ShieldCheck,
} from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import { Button } from '@/components/ui/button';
import { getFixedPageTranslationKeys, useAdminI18n } from '@/lib/admin-i18n';
import { formatEditorDateTime } from '@/lib/page-editor-utils';
import { dashboard } from '@/routes';
import {
    edit as pageEdit,
    index as pagesIndex,
    preview as pagePreview,
} from '@/routes/admin/pages';
import type { ManagedPageSummary } from '@/types';

interface AdminPagesProps {
    pages: ManagedPageSummary[];
}

const accentBars = [
    'bg-gradient-to-r from-[#083d8e] to-[#0eb4ad]',
    'bg-gradient-to-r from-[#0eb4ad] to-[#2dd4bf]',
    'bg-gradient-to-r from-[#083d8e] to-[#3b82f6]',
];

export default function AdminPages({ pages }: AdminPagesProps) {
    const { dateLocale, t } = useAdminI18n();

    return (
        <>
            <Head title={t('admin.pages.title')} />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title={t('admin.pages.title')}
                    description={t('admin.pages.description')}
                    statusLabel={t('admin.pages.badge')}
                    statusTone="brand"
                />

                {/* Fixed Scope Information Callout */}
                <div className="flex items-start gap-3 rounded-[20px] border border-brand-primary/25 bg-accent/60 p-4 dark:bg-accent/40">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-secondary dark:text-brand-primary">
                        <ShieldCheck className="size-4" />
                    </span>
                    <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-foreground">
                            {t('admin.pages.scopeTitle')}
                        </p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                            {t('admin.pages.scopeDesc')}
                        </p>
                    </div>
                </div>

                {/* Fixed 3-Page Cards */}
                <section
                    className="grid gap-5 lg:grid-cols-3"
                    aria-label={t('admin.pages.title')}
                >
                    {pages.map((page, idx) => {
                        const pageKeys = getFixedPageTranslationKeys(page.key);
                        const localizedTitle = pageKeys
                            ? t(pageKeys.titleKey)
                            : page.title;
                        const localizedSummary = pageKeys
                            ? t(pageKeys.summaryKey)
                            : page.summary;

                        const draftUpdatedLabel = formatEditorDateTime(
                            page.draft_updated_at,
                            dateLocale,
                        );
                        const publishedAtLabel = formatEditorDateTime(
                            page.published_at,
                            dateLocale,
                        );

                        return (
                            <article
                                key={page.key}
                                data-test={`page-card-${page.key}`}
                                className="flex flex-col justify-between overflow-hidden rounded-[20px] border border-border/80 bg-card shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none"
                            >
                                <div>
                                    {/* Gradient Accent Header */}
                                    <div
                                        className={`flex items-center justify-between gap-2 px-5 py-3.5 text-white ${accentBars[idx % accentBars.length]}`}
                                    >
                                        <div className="min-w-0">
                                            <h2 className="truncate text-base font-semibold">
                                                {t(
                                                    'admin.pages.pageCardTitle',
                                                    {
                                                        page: localizedTitle,
                                                    },
                                                )}
                                            </h2>
                                            <p className="text-[11px] text-white/80">
                                                {t('admin.pages.documentKey')}{' '}
                                                <code className="font-mono">
                                                    {page.key}
                                                </code>
                                            </p>
                                        </div>
                                        <code className="shrink-0 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium text-white">
                                            {page.path}
                                        </code>
                                    </div>

                                    {/* Card Content */}
                                    <div className="space-y-4 p-5">
                                        <p className="text-xs leading-relaxed text-muted-foreground">
                                            {localizedSummary}
                                        </p>

                                        {/* Publication & Sync Status Badges */}
                                        <div className="flex flex-wrap items-center gap-2">
                                            {!page.has_document ? (
                                                <AdminStatusBadge tone="neutral">
                                                    <AlertCircle className="size-3" />
                                                    {t(
                                                        'admin.pages.status.missingDoc',
                                                    )}
                                                </AdminStatusBadge>
                                            ) : page.is_published ? (
                                                <AdminStatusBadge tone="ready">
                                                    <Globe className="size-3" />
                                                    {t(
                                                        'admin.pages.status.published',
                                                    )}
                                                </AdminStatusBadge>
                                            ) : (
                                                <AdminStatusBadge tone="pending">
                                                    <AlertCircle className="size-3" />
                                                    {t(
                                                        'admin.pages.status.unpublished',
                                                    )}
                                                </AdminStatusBadge>
                                            )}

                                            {page.has_document ? (
                                                !page.has_draft ? (
                                                    <AdminStatusBadge tone="neutral">
                                                        {t(
                                                            'admin.pages.sync.noDraft',
                                                        )}
                                                    </AdminStatusBadge>
                                                ) : page.has_unpublished_changes ? (
                                                    <AdminStatusBadge tone="pending">
                                                        {t(
                                                            'admin.pages.sync.dirty',
                                                        )}
                                                    </AdminStatusBadge>
                                                ) : (
                                                    <AdminStatusBadge tone="brand">
                                                        <CheckCircle2 className="size-3" />
                                                        {t(
                                                            'admin.pages.sync.synced',
                                                        )}
                                                    </AdminStatusBadge>
                                                )
                                            ) : null}
                                        </div>

                                        {/* Metadata Details */}
                                        <dl className="space-y-2.5 rounded-2xl border border-border/70 bg-muted/25 p-3.5 text-xs">
                                            <div className="flex items-center justify-between gap-3">
                                                <dt className="flex items-center gap-1.5 text-muted-foreground">
                                                    <Lock className="size-3.5 text-brand-primary" />
                                                    {t(
                                                        'admin.pages.meta.essential',
                                                    )}
                                                </dt>
                                                <dd>
                                                    <code className="rounded bg-background px-1.5 py-0.5 text-[11px] font-medium text-foreground">
                                                        {page.essential_section}
                                                    </code>
                                                </dd>
                                            </div>

                                            <div className="flex items-center justify-between gap-3">
                                                <dt className="flex items-center gap-1.5 text-muted-foreground">
                                                    <Layers className="size-3.5 text-brand-primary" />
                                                    {t(
                                                        'admin.pages.meta.sections',
                                                    )}
                                                </dt>
                                                <dd className="font-medium text-foreground tabular-nums">
                                                    {page.has_draft
                                                        ? t(
                                                              'admin.pages.meta.sectionsCount',
                                                              {
                                                                  total: page.draft_section_count,
                                                                  visible:
                                                                      page.draft_visible_section_count,
                                                              },
                                                          )
                                                        : '—'}
                                                </dd>
                                            </div>

                                            <div className="flex flex-col gap-0.5 border-t border-border/60 pt-2">
                                                <dt className="flex items-center gap-1.5 text-muted-foreground">
                                                    <Clock className="size-3.5" />
                                                    {t(
                                                        'admin.pages.meta.draftUpdated',
                                                    )}
                                                </dt>
                                                <dd className="font-medium text-foreground">
                                                    {draftUpdatedLabel ??
                                                        t(
                                                            'admin.pages.meta.notAvailable',
                                                        )}
                                                    {page.draft_updated_by ? (
                                                        <span className="ml-1 font-normal text-muted-foreground">
                                                            (
                                                            {t(
                                                                'admin.pages.meta.updatedBy',
                                                                {
                                                                    name: page.draft_updated_by,
                                                                },
                                                            )}
                                                            )
                                                        </span>
                                                    ) : null}
                                                </dd>
                                            </div>

                                            <div className="flex flex-col gap-0.5 border-t border-border/60 pt-2">
                                                <dt className="text-muted-foreground">
                                                    {t(
                                                        'admin.pages.meta.publishedAt',
                                                    )}
                                                </dt>
                                                <dd className="font-medium text-foreground">
                                                    {publishedAtLabel ??
                                                        t(
                                                            'admin.pages.meta.notPublishedYet',
                                                        )}
                                                    {page.published_updated_by ? (
                                                        <span className="ml-1 font-normal text-muted-foreground">
                                                            (
                                                            {t(
                                                                'admin.pages.meta.updatedBy',
                                                                {
                                                                    name: page.published_updated_by,
                                                                },
                                                            )}
                                                            )
                                                        </span>
                                                    ) : null}
                                                </dd>
                                            </div>
                                        </dl>
                                    </div>
                                </div>

                                {/* Actions Footer */}
                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/75 bg-muted/15 px-5 py-3.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Button
                                            size="sm"
                                            asChild
                                            className="h-9 rounded-full px-4 text-xs font-semibold"
                                            data-test={`edit-page-${page.key}`}
                                        >
                                            <Link
                                                href={pageEdit.url(page.key)}
                                                prefetch
                                            >
                                                <FileEdit className="size-3.5" />
                                                {page.has_document &&
                                                page.has_draft
                                                    ? t(
                                                          'admin.pages.action.edit',
                                                      )
                                                    : t(
                                                          'admin.pages.action.inspect',
                                                      )}
                                                <ArrowRight className="size-3.5" />
                                            </Link>
                                        </Button>

                                        {page.has_document && page.has_draft ? (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                asChild
                                                className="h-9 rounded-full px-3.5 text-xs font-semibold"
                                                data-test={`preview-page-${page.key}`}
                                            >
                                                <a
                                                    href={pagePreview.url(
                                                        page.key,
                                                    )}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                >
                                                    <Eye className="size-3.5" />
                                                    {t(
                                                        'admin.pages.action.preview',
                                                    )}
                                                </a>
                                            </Button>
                                        ) : null}
                                    </div>

                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        asChild
                                        className="h-9 rounded-full px-3 text-xs text-brand-secondary hover:text-brand-primary dark:text-brand-primary"
                                    >
                                        <a
                                            href={page.path}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            {t('admin.pages.viewLive')}
                                            <ExternalLink className="size-3.5" />
                                        </a>
                                    </Button>
                                </div>
                            </article>
                        );
                    })}
                </section>
            </div>
        </>
    );
}

AdminPages.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            titleKey: 'nav.dashboard' as const,
            href: dashboard(),
        },
        {
            title: 'Pages',
            titleKey: 'nav.pages' as const,
            href: pagesIndex(),
        },
    ],
};
