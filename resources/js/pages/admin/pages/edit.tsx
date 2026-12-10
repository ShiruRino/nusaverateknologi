import { Head, Link, setLayoutProps } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    Clock,
    ExternalLink,
    Eye,
    EyeOff,
    FileWarning,
    Globe,
    Layers,
    Lock,
    ShieldAlert,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import { PageSectionInspector } from '@/components/admin/page-section-inspector';
import { Button } from '@/components/ui/button';
import { getFixedPageTranslationKeys, useAdminI18n } from '@/lib/admin-i18n';
import {
    formatEditorDateTime,
    getSectionLayoutLabelKey,
    getSectionTypeLabelKey,
} from '@/lib/page-editor-utils';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { edit as pageEdit, index as pagesIndex } from '@/routes/admin/pages';
import type {
    BreadcrumbItem,
    EditorMediaReference,
    PageEditorDraftSnapshot,
    PageEditorPageInfo,
    PageEditorPublishedSnapshot,
} from '@/types';

interface AdminPageEditProps {
    page: PageEditorPageInfo;
    draft: PageEditorDraftSnapshot | null;
    published: PageEditorPublishedSnapshot | null;
    mediaReferences: Record<string, EditorMediaReference>;
}

export default function AdminPageEdit({
    page,
    draft,
    published,
    mediaReferences,
}: AdminPageEditProps) {
    const { dateLocale, t } = useAdminI18n();

    const pageKeys = getFixedPageTranslationKeys(page.key);
    const localizedTitle = pageKeys ? t(pageKeys.titleKey) : page.title;
    const localizedSummary = pageKeys ? t(pageKeys.summaryKey) : page.summary;

    setLayoutProps<{ breadcrumbs: BreadcrumbItem[] }>({
        breadcrumbs: [
            {
                title: 'Dashboard',
                titleKey: 'nav.dashboard',
                href: dashboard(),
            },
            {
                title: 'Pages',
                titleKey: 'nav.pages',
                href: pagesIndex(),
            },
            {
                title: localizedTitle,
                titleKey: pageKeys?.titleKey,
                href: pageEdit.url(page.key),
            },
        ],
    });

    const sections = draft?.content.sections ?? [];
    const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
        () => sections[0]?.id ?? null,
    );

    useEffect(() => {
        if (sections.length === 0) {
            setSelectedSectionId(null);

            return;
        }

        const stillExists = sections.some(
            (section) => section.id === selectedSectionId,
        );

        if (!stillExists) {
            setSelectedSectionId(sections[0].id);
        }
    }, [sections, selectedSectionId]);

    const selectedIndex = sections.findIndex(
        (section) => section.id === selectedSectionId,
    );
    const selectedSection =
        selectedIndex >= 0 ? sections[selectedIndex] : (sections[0] ?? null);
    const resolvedIndex = selectedIndex >= 0 ? selectedIndex : 0;

    const draftUpdatedAtLabel = formatEditorDateTime(
        draft?.updated_at ?? null,
        dateLocale,
    );
    const publishedAtLabel = formatEditorDateTime(
        published?.published_at ?? null,
        dateLocale,
    );

    const visibleDraftSections = sections.filter(
        (section) => section.is_visible,
    ).length;

    return (
        <>
            <Head
                title={t('admin.pageEditor.headTitle', {
                    page: localizedTitle,
                })}
            />

            <div className="flex flex-1 flex-col gap-6">
                {/* Editor Top Header */}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                size="sm"
                                variant="outline"
                                asChild
                                className="h-8 rounded-full px-3 text-xs"
                            >
                                <Link href={pagesIndex()} prefetch>
                                    <ArrowLeft className="size-3.5" />
                                    {t('admin.pageEditor.backToPages')}
                                </Link>
                            </Button>

                            <code className="rounded-full border border-border/80 bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                                {page.key}
                            </code>

                            <code className="rounded-full border border-border/80 bg-card px-2.5 py-0.5 text-xs text-muted-foreground">
                                {page.path}
                            </code>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
                                {t('admin.pageEditor.headTitle', {
                                    page: localizedTitle,
                                })}
                            </h1>

                            {!page.has_document ? (
                                <AdminStatusBadge tone="neutral">
                                    <AlertCircle className="size-3" />
                                    {t('admin.pages.status.missingDoc')}
                                </AdminStatusBadge>
                            ) : page.is_published ? (
                                <AdminStatusBadge tone="ready">
                                    <Globe className="size-3" />
                                    {t('admin.pages.status.published')}
                                </AdminStatusBadge>
                            ) : (
                                <AdminStatusBadge tone="pending">
                                    <AlertCircle className="size-3" />
                                    {t('admin.pages.status.unpublished')}
                                </AdminStatusBadge>
                            )}

                            {page.has_document ? (
                                !page.has_draft ? (
                                    <AdminStatusBadge tone="neutral">
                                        {t('admin.pages.sync.noDraft')}
                                    </AdminStatusBadge>
                                ) : page.has_unpublished_changes ? (
                                    <AdminStatusBadge tone="pending">
                                        {t('admin.pages.sync.dirty')}
                                    </AdminStatusBadge>
                                ) : (
                                    <AdminStatusBadge tone="brand">
                                        <CheckCircle2 className="size-3" />
                                        {t('admin.pages.sync.synced')}
                                    </AdminStatusBadge>
                                )
                            ) : null}
                        </div>

                        <p className="max-w-3xl text-sm text-muted-foreground">
                            {localizedSummary}
                        </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button
                            size="sm"
                            variant="outline"
                            asChild
                            className="h-9 rounded-full px-4 text-xs font-semibold"
                        >
                            <a
                                href={page.path}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                {t('admin.pageEditor.viewLive')}
                                <ExternalLink className="size-3.5" />
                            </a>
                        </Button>
                    </div>
                </div>

                {/* Honest Read-Only Foundation Notice */}
                <div className="flex items-start gap-3 rounded-[20px] border border-brand-primary/25 bg-accent/60 p-4 dark:bg-accent/40">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-secondary dark:text-brand-primary">
                        <Layers className="size-4" />
                    </span>
                    <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-foreground">
                            {t('admin.pageEditor.foundationTitle')}
                        </p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                            {t('admin.pageEditor.foundationDesc')}
                        </p>
                    </div>
                </div>

                {/* Missing Document State */}
                {!page.has_document ? (
                    <div
                        className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-border bg-card px-6 py-16 text-center"
                        data-test="editor-missing-document"
                    >
                        <span className="flex size-12 items-center justify-center rounded-2xl bg-amber-500/12 text-amber-700 dark:text-amber-300">
                            <ShieldAlert className="size-5" />
                        </span>
                        <h2 className="mt-4 text-base font-semibold text-foreground">
                            {t('admin.pageEditor.emptyDocTitle')}
                        </h2>
                        <p className="mt-1.5 max-w-lg text-sm text-muted-foreground">
                            {t('admin.pageEditor.emptyDocDesc', {
                                key: page.key,
                            })}
                        </p>
                        <Button
                            size="sm"
                            variant="outline"
                            asChild
                            className="mt-5 rounded-full px-4 text-xs"
                        >
                            <Link href={pagesIndex()}>
                                <ArrowLeft className="size-3.5" />
                                {t('admin.pageEditor.backToPages')}
                            </Link>
                        </Button>
                    </div>
                ) : (
                    <>
                        {/* Snapshot Status & Metadata Summary Strip */}
                        <div className="grid gap-4 md:grid-cols-3">
                            {/* Draft Status Card */}
                            <div
                                className="rounded-[20px] border border-border/80 bg-card p-4 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none"
                                data-test="editor-draft-status"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                        {t(
                                            'admin.pageEditor.snapshotDraftTitle',
                                        )}
                                    </span>
                                    <AdminStatusBadge
                                        tone={draft ? 'brand' : 'neutral'}
                                    >
                                        {draft
                                            ? t(
                                                  'admin.pageEditor.snapshotStateDraft',
                                              )
                                            : t(
                                                  'admin.pageEditor.snapshotStateMissing',
                                              )}
                                    </AdminStatusBadge>
                                </div>
                                <dl className="mt-3 space-y-1.5 text-xs">
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="flex items-center gap-1 text-muted-foreground">
                                            <Clock className="size-3.5" />
                                            {t('admin.pageEditor.updatedAt')}
                                        </dt>
                                        <dd className="font-medium text-foreground">
                                            {draftUpdatedAtLabel ?? '—'}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-muted-foreground">
                                            {t('admin.pageEditor.updatedBy')}
                                        </dt>
                                        <dd className="font-medium text-foreground">
                                            {draft
                                                ? (draft.updated_by ??
                                                  t(
                                                      'admin.pageEditor.systemAuthor',
                                                  ))
                                                : '—'}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-muted-foreground">
                                            {t('admin.pages.meta.sections')}
                                        </dt>
                                        <dd className="font-medium text-foreground tabular-nums">
                                            {draft
                                                ? t(
                                                      'admin.pageEditor.sectionsSummary',
                                                      {
                                                          total: sections.length,
                                                          visible:
                                                              visibleDraftSections,
                                                      },
                                                  )
                                                : '—'}
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            {/* Published Status Card */}
                            <div
                                className="rounded-[20px] border border-border/80 bg-card p-4 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none"
                                data-test="editor-published-status"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                        {t(
                                            'admin.pageEditor.snapshotPublishedTitle',
                                        )}
                                    </span>
                                    <AdminStatusBadge
                                        tone={published ? 'ready' : 'pending'}
                                    >
                                        {published
                                            ? t('admin.pages.status.published')
                                            : t(
                                                  'admin.pages.status.unpublished',
                                              )}
                                    </AdminStatusBadge>
                                </div>
                                <dl className="mt-3 space-y-1.5 text-xs">
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-muted-foreground">
                                            {t('admin.pageEditor.publishedAt')}
                                        </dt>
                                        <dd className="font-medium text-foreground">
                                            {publishedAtLabel ??
                                                t(
                                                    'admin.pages.meta.notPublishedYet',
                                                )}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-muted-foreground">
                                            {t('admin.pageEditor.updatedBy')}
                                        </dt>
                                        <dd className="font-medium text-foreground">
                                            {published
                                                ? (published.updated_by ??
                                                  t(
                                                      'admin.pageEditor.systemAuthor',
                                                  ))
                                                : '—'}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-muted-foreground">
                                            {t('admin.pages.meta.sections')}
                                        </dt>
                                        <dd className="font-medium text-foreground tabular-nums">
                                            {published
                                                ? t(
                                                      'admin.pageEditor.sectionsSummary',
                                                      {
                                                          total: published.section_count,
                                                          visible:
                                                              published.visible_section_count,
                                                      },
                                                  )
                                                : '—'}
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            {/* Page SEO & Subtitle Metadata Card */}
                            <div
                                className="rounded-[20px] border border-border/80 bg-card p-4 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none"
                                data-test="editor-page-metadata"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                        {t('admin.pageEditor.pageMetaTitle')}
                                    </span>
                                    <AdminStatusBadge tone="neutral">
                                        {t('common.readOnly')}
                                    </AdminStatusBadge>
                                </div>
                                {draft ? (
                                    <dl className="mt-3 space-y-1.5 text-xs">
                                        <div>
                                            <dt className="text-muted-foreground">
                                                {t('admin.pageEditor.seoTitle')}
                                            </dt>
                                            <dd className="truncate font-medium text-foreground">
                                                {draft.content.seo.title || '—'}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-muted-foreground">
                                                {t(
                                                    'admin.pageEditor.seoDescription',
                                                )}
                                            </dt>
                                            <dd className="line-clamp-2 text-muted-foreground">
                                                {draft.content.seo
                                                    .description || '—'}
                                            </dd>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 pt-0.5">
                                            <dt className="text-muted-foreground">
                                                {t(
                                                    'admin.pageEditor.pageSubtitle',
                                                )}
                                            </dt>
                                            <dd className="font-medium text-foreground">
                                                {draft.content.page_subtitle ||
                                                    '—'}
                                            </dd>
                                        </div>
                                    </dl>
                                ) : (
                                    <p className="mt-3 text-xs text-muted-foreground">
                                        {t('admin.pages.meta.notAvailable')}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Missing Draft State */}
                        {!draft ? (
                            <div
                                className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-border bg-card px-6 py-16 text-center"
                                data-test="editor-missing-draft"
                            >
                                <span className="flex size-12 items-center justify-center rounded-2xl bg-amber-500/12 text-amber-700 dark:text-amber-300">
                                    <FileWarning className="size-5" />
                                </span>
                                <h2 className="mt-4 text-base font-semibold text-foreground">
                                    {t('admin.pageEditor.emptyDraftTitle')}
                                </h2>
                                <p className="mt-1.5 max-w-lg text-sm text-muted-foreground">
                                    {t('admin.pageEditor.emptyDraftDesc', {
                                        key: page.key,
                                    })}
                                </p>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    asChild
                                    className="mt-5 rounded-full px-4 text-xs"
                                >
                                    <Link href={pagesIndex()}>
                                        <ArrowLeft className="size-3.5" />
                                        {t('admin.pageEditor.backToPages')}
                                    </Link>
                                </Button>
                            </div>
                        ) : (
                            /* Two-Panel Editor Foundation */
                            <div
                                className="grid items-start gap-6 lg:grid-cols-12"
                                data-test="editor-two-panel"
                            >
                                {/* Left Panel: Ordered Section List */}
                                <aside
                                    aria-label={t(
                                        'admin.pageEditor.sectionsPanelTitle',
                                    )}
                                    className="rounded-[20px] border border-border/80 bg-card p-4 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] sm:p-5 lg:col-span-5 xl:col-span-4 dark:shadow-none"
                                    data-test="editor-sections-panel"
                                >
                                    <div className="flex items-start justify-between gap-3 border-b border-border/75 pb-3.5">
                                        <div>
                                            <h2 className="text-base font-semibold text-foreground">
                                                {t(
                                                    'admin.pageEditor.sectionsPanelTitle',
                                                )}
                                            </h2>
                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                {t(
                                                    'admin.pageEditor.sectionsPanelDesc',
                                                )}
                                            </p>
                                        </div>
                                        <AdminStatusBadge tone="neutral">
                                            {t(
                                                'admin.pageEditor.sectionsCount',
                                                {
                                                    count: sections.length,
                                                },
                                            )}
                                        </AdminStatusBadge>
                                    </div>

                                    {sections.length === 0 ? (
                                        <div className="py-10 text-center text-xs text-muted-foreground">
                                            {t(
                                                'admin.pageEditor.emptySectionsTitle',
                                            )}
                                        </div>
                                    ) : (
                                        <ol className="mt-4 space-y-2.5">
                                            {sections.map((section, idx) => {
                                                const isSelected =
                                                    selectedSection?.id ===
                                                    section.id;
                                                const isEssential =
                                                    section.type ===
                                                    page.essential_section;
                                                const typeKey =
                                                    getSectionTypeLabelKey(
                                                        section.type,
                                                    );
                                                const layoutKey =
                                                    getSectionLayoutLabelKey(
                                                        section.layout,
                                                    );
                                                const friendlyType = typeKey
                                                    ? t(typeKey)
                                                    : section.type;
                                                const friendlyLayout = layoutKey
                                                    ? t(layoutKey)
                                                    : section.layout;

                                                return (
                                                    <li
                                                        key={
                                                            section.id ||
                                                            `${section.type}-${idx}`
                                                        }
                                                    >
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setSelectedSectionId(
                                                                    section.id,
                                                                )
                                                            }
                                                            aria-pressed={
                                                                isSelected
                                                            }
                                                            data-test={`section-item-${section.type}-${idx}`}
                                                            className={cn(
                                                                'group w-full rounded-2xl border p-3.5 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                                                isSelected
                                                                    ? 'border-brand-primary bg-brand-primary/8 shadow-xs ring-1 ring-brand-primary/35 dark:bg-brand-primary/14'
                                                                    : 'border-border/75 bg-background/60 hover:border-brand-primary/45 hover:bg-muted/40',
                                                            )}
                                                        >
                                                            <div className="flex items-start justify-between gap-2">
                                                                <div className="flex min-w-0 items-center gap-2">
                                                                    <span
                                                                        className={cn(
                                                                            'inline-flex size-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold tabular-nums',
                                                                            isSelected
                                                                                ? 'bg-brand-primary text-white dark:text-[#04131a]'
                                                                                : 'bg-muted text-muted-foreground',
                                                                        )}
                                                                    >
                                                                        {String(
                                                                            idx +
                                                                                1,
                                                                        ).padStart(
                                                                            2,
                                                                            '0',
                                                                        )}
                                                                    </span>
                                                                    <span className="truncate text-sm font-semibold text-foreground">
                                                                        {
                                                                            friendlyType
                                                                        }
                                                                    </span>
                                                                </div>

                                                                {isEssential ? (
                                                                    <AdminStatusBadge tone="brand">
                                                                        <Lock className="size-3" />
                                                                        {t(
                                                                            'admin.pageEditor.essentialBadge',
                                                                        )}
                                                                    </AdminStatusBadge>
                                                                ) : null}
                                                            </div>

                                                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                                                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                                                                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                                                                        {
                                                                            section.type
                                                                        }
                                                                    </code>
                                                                    {friendlyLayout ? (
                                                                        <span className="truncate">
                                                                            ·{' '}
                                                                            {
                                                                                friendlyLayout
                                                                            }
                                                                        </span>
                                                                    ) : null}
                                                                </div>

                                                                <AdminStatusBadge
                                                                    tone={
                                                                        section.is_visible
                                                                            ? 'ready'
                                                                            : 'neutral'
                                                                    }
                                                                >
                                                                    {section.is_visible ? (
                                                                        <Eye className="size-3" />
                                                                    ) : (
                                                                        <EyeOff className="size-3" />
                                                                    )}
                                                                    {section.is_visible
                                                                        ? t(
                                                                              'admin.pageEditor.visibleBadge',
                                                                          )
                                                                        : t(
                                                                              'admin.pageEditor.hiddenBadge',
                                                                          )}
                                                                </AdminStatusBadge>
                                                            </div>
                                                        </button>
                                                    </li>
                                                );
                                            })}
                                        </ol>
                                    )}
                                </aside>

                                {/* Right Panel: Selected Section Read-Only Inspector */}
                                <div className="min-w-0 lg:col-span-7 xl:col-span-8">
                                    <PageSectionInspector
                                        pageKey={page.key}
                                        essentialSection={
                                            page.essential_section
                                        }
                                        section={selectedSection}
                                        sectionIndex={resolvedIndex}
                                        hasSections={sections.length > 0}
                                        mediaReferences={mediaReferences}
                                    />
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </>
    );
}
