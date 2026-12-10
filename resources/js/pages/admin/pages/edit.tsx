import type { PendingVisit } from '@inertiajs/core';
import { Head, Link, router, setLayoutProps } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowDown,
    ArrowLeft,
    ArrowUp,
    CheckCircle2,
    Clock,
    Copy,
    ExternalLink,
    Eye,
    EyeOff,
    FileWarning,
    Globe,
    Layers,
    Lock,
    Plus,
    RotateCcw,
    Save,
    ShieldAlert,
    Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import { TextFieldControl } from '@/components/admin/page-editor/editor-field-primitives';
import { PageSectionForm } from '@/components/admin/page-editor/page-section-form';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { getFixedPageTranslationKeys, useAdminI18n } from '@/lib/admin-i18n';
import {
    formatEditorDateTime,
    getSectionLayoutLabelKey,
    getSectionTypeLabelKey,
} from '@/lib/page-editor-utils';
import {
    ALLOWED_ADDITIONAL_SECTIONS,
    ALLOWED_LAYOUTS_BY_TYPE,
    arePageContentsEqual,
    canDeleteSection,
    canDuplicateSection,
    canMoveSection,
    canToggleSectionVisibility,
    createDefaultSection,
    deepClone,
    duplicateSectionEnvelope,
    isEssentialSection,
    moveArrayItem,
    PAGE_METADATA_LIMITS,
    type PageEditorDraftContent,
    type SectionTypeKey,
    validatePageContent,
} from '@/lib/page-section-registry';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { edit as pageEdit, index as pagesIndex } from '@/routes/admin/pages';
import type {
    BreadcrumbItem,
    EditorMediaReference,
    EditorSectionEnvelope,
    MediaPickerItem,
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

    const [draftContent, setDraftContent] =
        useState<PageEditorDraftContent | null>(() =>
            draft ? deepClone(draft.content) : null,
        );
    const [localMediaReferences, setLocalMediaReferences] = useState<
        Record<string, EditorMediaReference>
    >(() => ({ ...mediaReferences }));
    const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
        () => draft?.content.sections[0]?.id ?? null,
    );

    const [addSectionOpen, setAddSectionOpen] = useState(false);
    const [sectionPendingDelete, setSectionPendingDelete] =
        useState<EditorSectionEnvelope | null>(null);
    const [resetDialogOpen, setResetDialogOpen] = useState(false);
    const [pendingLeaveVisit, setPendingLeaveVisit] =
        useState<PendingVisit | null>(null);

    const loadedContextRef = useRef<string>(
        `${page.key}:${draft?.id ?? 'none'}`,
    );
    useEffect(() => {
        const nextContext = `${page.key}:${draft?.id ?? 'none'}`;
        if (loadedContextRef.current !== nextContext) {
            loadedContextRef.current = nextContext;
            const nextContent = draft ? deepClone(draft.content) : null;
            setDraftContent(nextContent);
            setLocalMediaReferences({ ...mediaReferences });
            setSelectedSectionId(nextContent?.sections[0]?.id ?? null);
            setAddSectionOpen(false);
            setSectionPendingDelete(null);
            setResetDialogOpen(false);
            setPendingLeaveVisit(null);
        }
    }, [page.key, draft, mediaReferences]);

    const sections = useMemo(
        () => draftContent?.sections ?? [],
        [draftContent],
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

    const hasLocalUnsavedChanges = useMemo(() => {
        if (!draft || !draftContent) {
            return false;
        }

        return !arePageContentsEqual(draftContent, draft.content);
    }, [draft, draftContent]);

    const validationResult = useMemo(() => {
        if (!draftContent) {
            return null;
        }

        return validatePageContent(page.key, draftContent);
    }, [page.key, draftContent]);

    const allowNavigationRef = useRef(false);
    const hasDirtyRef = useRef(false);
    hasDirtyRef.current = hasLocalUnsavedChanges;

    useEffect(() => {
        const handleBeforeUnload = (event: BeforeUnloadEvent) => {
            if (!hasDirtyRef.current) {
                return;
            }

            event.preventDefault();
            event.returnValue = '';
        };

        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, []);

    useEffect(() => {
        const unsubscribe = router.on('before', (event) => {
            if (allowNavigationRef.current || !hasDirtyRef.current) {
                return;
            }

            const visit = event.detail.visit;
            if (visit.prefetch) {
                return;
            }

            setPendingLeaveVisit(visit);

            return false;
        });

        return () => {
            unsubscribe();
        };
    }, []);

    const selectedIndex = sections.findIndex(
        (section) => section.id === selectedSectionId,
    );
    const resolvedIndex = selectedIndex >= 0 ? selectedIndex : 0;
    const selectedSection =
        selectedIndex >= 0 ? sections[selectedIndex] : (sections[0] ?? null);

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

    const availableAdditionalSections = ALLOWED_ADDITIONAL_SECTIONS[page.key];

    const handleMediaResolved = (media: MediaPickerItem) => {
        setLocalMediaReferences((prev) => ({
            ...prev,
            [String(media.id)]: {
                id: media.id,
                original_name: media.original_name,
                mime_type: media.mime_type,
                size: media.size,
                alt_text: media.alt_text,
                url: media.url,
            },
        }));
    };

    const handleUpdateMetadata = (
        field: 'seo.title' | 'seo.description' | 'page_subtitle',
        value: string,
    ) => {
        setDraftContent((prev) => {
            if (!prev) {
                return prev;
            }

            if (field === 'seo.title') {
                return {
                    ...prev,
                    seo: {
                        ...prev.seo,
                        title: value,
                    },
                };
            }

            if (field === 'seo.description') {
                return {
                    ...prev,
                    seo: {
                        ...prev.seo,
                        description: value,
                    },
                };
            }

            return {
                ...prev,
                page_subtitle: value,
            };
        });
    };

    const handleChangeSection = (nextSection: EditorSectionEnvelope) => {
        setDraftContent((prev) => {
            if (!prev) {
                return prev;
            }

            return {
                ...prev,
                sections: prev.sections.map((item) =>
                    item.id === nextSection.id ? nextSection : item,
                ),
            };
        });
    };

    const handleAddSection = (type: SectionTypeKey) => {
        const created = createDefaultSection(type);

        setDraftContent((prev) => {
            if (!prev) {
                return prev;
            }

            return {
                ...prev,
                sections: [...prev.sections, created],
            };
        });
        setSelectedSectionId(created.id);
        setAddSectionOpen(false);
    };

    const handleMoveSection = (index: number, direction: 'up' | 'down') => {
        setDraftContent((prev) => {
            if (
                !prev ||
                !canMoveSection(page.key, prev.sections, index, direction)
            ) {
                return prev;
            }

            const targetIndex = direction === 'up' ? index - 1 : index + 1;

            return {
                ...prev,
                sections: moveArrayItem(prev.sections, index, targetIndex),
            };
        });
    };

    const handleToggleVisibility = (section: EditorSectionEnvelope) => {
        if (!canToggleSectionVisibility(page.key, section.type)) {
            return;
        }

        handleChangeSection({
            ...section,
            is_visible: !section.is_visible,
        });
    };

    const handleDuplicateSection = (
        index: number,
        section: EditorSectionEnvelope,
    ) => {
        if (!canDuplicateSection(page.key, section.type)) {
            return;
        }

        const duplicated = duplicateSectionEnvelope(section);

        setDraftContent((prev) => {
            if (!prev) {
                return prev;
            }

            const nextSections = [...prev.sections];
            nextSections.splice(index + 1, 0, duplicated);

            return {
                ...prev,
                sections: nextSections,
            };
        });
        setSelectedSectionId(duplicated.id);
    };

    const handleConfirmDeleteSection = () => {
        if (!sectionPendingDelete) {
            return;
        }

        const deletingId = sectionPendingDelete.id;
        if (!canDeleteSection(page.key, sectionPendingDelete.type)) {
            setSectionPendingDelete(null);

            return;
        }

        setDraftContent((prev) => {
            if (!prev) {
                return prev;
            }

            const deletedIndex = prev.sections.findIndex(
                (item) => item.id === deletingId,
            );
            const nextSections = prev.sections.filter(
                (item) => item.id !== deletingId,
            );

            if (selectedSectionId === deletingId) {
                const fallbackSection =
                    nextSections[deletedIndex] ??
                    nextSections[deletedIndex - 1] ??
                    nextSections[0] ??
                    null;
                setSelectedSectionId(fallbackSection?.id ?? null);
            }

            return {
                ...prev,
                sections: nextSections,
            };
        });
        setSectionPendingDelete(null);
    };

    const handleConfirmResetLocal = () => {
        if (!draft) {
            setResetDialogOpen(false);

            return;
        }

        const restored = deepClone(draft.content);
        setDraftContent(restored);
        setLocalMediaReferences({ ...mediaReferences });
        setSelectedSectionId((currentId) => {
            if (
                currentId &&
                restored.sections.some((section) => section.id === currentId)
            ) {
                return currentId;
            }

            return restored.sections[0]?.id ?? null;
        });
        setResetDialogOpen(false);
    };

    const handleConfirmLeave = () => {
        if (!pendingLeaveVisit) {
            return;
        }

        const visitToResume = pendingLeaveVisit;
        setPendingLeaveVisit(null);
        allowNavigationRef.current = true;

        router.visit(visitToResume.url.href, {
            method: visitToResume.method,
            data: visitToResume.data,
            replace: visitToResume.replace,
            preserveScroll: visitToResume.preserveScroll,
            preserveState: visitToResume.preserveState,
            only: visitToResume.only,
            except: visitToResume.except,
            headers: visitToResume.headers,
            onFinish: () => {
                allowNavigationRef.current = false;
            },
            onCancel: () => {
                allowNavigationRef.current = false;
            },
            onError: () => {
                allowNavigationRef.current = false;
            },
        });
    };

    const pendingDeleteTypeKey = sectionPendingDelete
        ? getSectionTypeLabelKey(sectionPendingDelete.type)
        : null;
    const pendingDeleteName = sectionPendingDelete
        ? pendingDeleteTypeKey
            ? t(pendingDeleteTypeKey)
            : sectionPendingDelete.type
        : '';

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
                                <Link
                                    href={pagesIndex()}
                                    prefetch
                                    data-test="editor-back-to-pages"
                                >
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

                        <div className="flex flex-wrap items-center gap-2">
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

                            {draft && draftContent ? (
                                <AdminStatusBadge
                                    tone={
                                        hasLocalUnsavedChanges
                                            ? 'pending'
                                            : 'neutral'
                                    }
                                    data-test="editor-local-status"
                                >
                                    {hasLocalUnsavedChanges
                                        ? t(
                                              'admin.pageEditor.localStatus.dirty',
                                          )
                                        : t(
                                              'admin.pageEditor.localStatus.clean',
                                          )}
                                </AdminStatusBadge>
                            ) : null}

                            {draft && validationResult ? (
                                <AdminStatusBadge
                                    tone={
                                        validationResult.totalIssues > 0
                                            ? 'pending'
                                            : 'ready'
                                    }
                                    data-test="editor-validation-summary"
                                >
                                    {validationResult.totalIssues > 0 ? (
                                        <AlertCircle className="size-3" />
                                    ) : (
                                        <CheckCircle2 className="size-3" />
                                    )}
                                    {validationResult.totalIssues > 0
                                        ? t(
                                              'admin.pageEditor.form.validationSummary',
                                              {
                                                  count: validationResult.totalIssues,
                                              },
                                          )
                                        : t(
                                              'admin.pageEditor.form.validationClean',
                                          )}
                                </AdminStatusBadge>
                            ) : null}
                        </div>

                        <p className="max-w-3xl text-sm text-muted-foreground">
                            {localizedSummary}
                        </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {draft ? (
                            <>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={!hasLocalUnsavedChanges}
                                    onClick={() => setResetDialogOpen(true)}
                                    data-test="editor-reset-local"
                                    className="h-9 rounded-full px-3.5 text-xs font-semibold"
                                >
                                    <RotateCcw className="size-3.5" />
                                    {t('admin.pageEditor.resetLocal')}
                                </Button>

                                <Button
                                    type="button"
                                    size="sm"
                                    disabled
                                    title={t('admin.pageEditor.builderDesc')}
                                    data-test="editor-save-draft-pending"
                                    className="h-9 rounded-full px-3.5 text-xs font-semibold"
                                >
                                    <Save className="size-3.5" />
                                    {t('admin.pageEditor.saveDraftPending')}
                                </Button>
                            </>
                        ) : null}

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

                {/* Honest NSV-04C2 Local Builder Notice */}
                <div
                    className="flex items-start gap-3 rounded-[20px] border border-brand-primary/25 bg-accent/60 p-4 dark:bg-accent/40"
                    data-test="editor-builder-notice"
                >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-secondary dark:text-brand-primary">
                        <Layers className="size-4" />
                    </span>
                    <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-foreground">
                            {t('admin.pageEditor.builderTitle')}
                        </p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                            {t('admin.pageEditor.builderDesc')}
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
                        {/* Snapshot Status & Editable Page Metadata Strip */}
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
                                            {draftContent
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

                            {/* Editable Page SEO & Subtitle Metadata Card */}
                            <div
                                className="rounded-[20px] border border-border/80 bg-card p-4 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none"
                                data-test="editor-page-metadata"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                        {t('admin.pageEditor.pageMetaTitle')}
                                    </span>
                                    <AdminStatusBadge tone="brand">
                                        {t('admin.pageEditor.form.modeBadge')}
                                    </AdminStatusBadge>
                                </div>
                                {draftContent ? (
                                    <div className="mt-3 space-y-3">
                                        <TextFieldControl
                                            label={t(
                                                'admin.pageEditor.seoTitle',
                                            )}
                                            value={draftContent.seo.title}
                                            maxLength={
                                                PAGE_METADATA_LIMITS.seoTitle
                                            }
                                            issue={
                                                validationResult
                                                    ?.metadataIssues[
                                                    'seo.title'
                                                ] ?? null
                                            }
                                            dataTest="meta-seo-title"
                                            onChange={(next) =>
                                                handleUpdateMetadata(
                                                    'seo.title',
                                                    next,
                                                )
                                            }
                                        />
                                        <TextFieldControl
                                            label={t(
                                                'admin.pageEditor.seoDescription',
                                            )}
                                            value={draftContent.seo.description}
                                            maxLength={
                                                PAGE_METADATA_LIMITS.seoDescription
                                            }
                                            multiline
                                            rows={2}
                                            issue={
                                                validationResult
                                                    ?.metadataIssues[
                                                    'seo.description'
                                                ] ?? null
                                            }
                                            dataTest="meta-seo-description"
                                            onChange={(next) =>
                                                handleUpdateMetadata(
                                                    'seo.description',
                                                    next,
                                                )
                                            }
                                        />
                                        <TextFieldControl
                                            label={t(
                                                'admin.pageEditor.pageSubtitle',
                                            )}
                                            value={draftContent.page_subtitle}
                                            maxLength={
                                                PAGE_METADATA_LIMITS.pageSubtitle
                                            }
                                            issue={
                                                validationResult?.metadataIssues
                                                    .page_subtitle ?? null
                                            }
                                            dataTest="meta-page-subtitle"
                                            onChange={(next) =>
                                                handleUpdateMetadata(
                                                    'page_subtitle',
                                                    next,
                                                )
                                            }
                                        />
                                    </div>
                                ) : (
                                    <p className="mt-3 text-xs text-muted-foreground">
                                        {t('admin.pages.meta.notAvailable')}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Missing Draft State */}
                        {!draft || !draftContent ? (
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
                            /* Two-Panel Interactive Section Builder */
                            <div
                                className="grid items-start gap-6 lg:grid-cols-12"
                                data-test="editor-two-panel"
                            >
                                {/* Left Panel: Ordered Section Structure */}
                                <aside
                                    aria-label={t(
                                        'admin.pageEditor.sectionsPanelTitle',
                                    )}
                                    className="rounded-[20px] border border-border/80 bg-card p-4 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] sm:p-5 lg:col-span-5 xl:col-span-4 dark:shadow-none"
                                    data-test="editor-sections-panel"
                                >
                                    <div className="flex items-start justify-between gap-3 border-b border-border/75 pb-3.5">
                                        <div className="min-w-0">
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
                                        <AdminStatusBadge
                                            tone="neutral"
                                            className="shrink-0"
                                        >
                                            {t(
                                                'admin.pageEditor.sectionsCount',
                                                {
                                                    count: sections.length,
                                                },
                                            )}
                                        </AdminStatusBadge>
                                    </div>

                                    <div className="mt-3.5">
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={() =>
                                                setAddSectionOpen(true)
                                            }
                                            data-test="editor-add-section"
                                            className="h-9 w-full rounded-xl text-xs font-semibold"
                                        >
                                            <Plus className="size-3.5" />
                                            {t('admin.pageEditor.addSection')}
                                        </Button>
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
                                                    isEssentialSection(
                                                        page.key,
                                                        section.type,
                                                    );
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

                                                const canMoveUp =
                                                    canMoveSection(
                                                        page.key,
                                                        sections,
                                                        idx,
                                                        'up',
                                                    );
                                                const canMoveDown =
                                                    canMoveSection(
                                                        page.key,
                                                        sections,
                                                        idx,
                                                        'down',
                                                    );
                                                const canDuplicate =
                                                    canDuplicateSection(
                                                        page.key,
                                                        section.type,
                                                    );
                                                const canDelete =
                                                    canDeleteSection(
                                                        page.key,
                                                        section.type,
                                                    );
                                                const canToggleVisible =
                                                    canToggleSectionVisibility(
                                                        page.key,
                                                        section.type,
                                                    );
                                                const sectionIssues =
                                                    validationResult
                                                        ?.sectionIssuesById[
                                                        section.id
                                                    ] ?? [];

                                                return (
                                                    <li
                                                        key={
                                                            section.id ||
                                                            `${section.type}-${idx}`
                                                        }
                                                        className={cn(
                                                            'rounded-2xl border transition-all',
                                                            isSelected
                                                                ? 'border-brand-primary bg-brand-primary/8 shadow-xs ring-1 ring-brand-primary/35 dark:bg-brand-primary/14'
                                                                : 'border-border/75 bg-background/60 hover:border-brand-primary/45 hover:bg-muted/40',
                                                        )}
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
                                                            className="w-full rounded-t-2xl p-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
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

                                                                <div className="flex shrink-0 items-center gap-1">
                                                                    {sectionIssues.length >
                                                                    0 ? (
                                                                        <AdminStatusBadge
                                                                            tone="pending"
                                                                            data-test={`section-issues-badge-${idx}`}
                                                                        >
                                                                            <AlertCircle className="size-3" />
                                                                            {
                                                                                sectionIssues.length
                                                                            }
                                                                        </AdminStatusBadge>
                                                                    ) : null}

                                                                    {isEssential ? (
                                                                        <AdminStatusBadge tone="brand">
                                                                            <Lock className="size-3" />
                                                                            {t(
                                                                                'admin.pageEditor.essentialBadge',
                                                                            )}
                                                                        </AdminStatusBadge>
                                                                    ) : null}
                                                                </div>
                                                            </div>

                                                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                                                                <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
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

                                                        {/* Section Structure Action Bar */}
                                                        <div className="flex flex-wrap items-center justify-between gap-1 border-t border-border/60 px-2.5 py-2">
                                                            <div className="flex items-center gap-1">
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    disabled={
                                                                        !canMoveUp
                                                                    }
                                                                    onClick={() =>
                                                                        handleMoveSection(
                                                                            idx,
                                                                            'up',
                                                                        )
                                                                    }
                                                                    aria-label={t(
                                                                        'admin.pageEditor.action.moveUp',
                                                                    )}
                                                                    title={t(
                                                                        'admin.pageEditor.action.moveUp',
                                                                    )}
                                                                    data-test={`section-move-up-${idx}`}
                                                                    className="size-7 rounded-lg p-0"
                                                                >
                                                                    <ArrowUp className="size-3.5" />
                                                                </Button>
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    disabled={
                                                                        !canMoveDown
                                                                    }
                                                                    onClick={() =>
                                                                        handleMoveSection(
                                                                            idx,
                                                                            'down',
                                                                        )
                                                                    }
                                                                    aria-label={t(
                                                                        'admin.pageEditor.action.moveDown',
                                                                    )}
                                                                    title={t(
                                                                        'admin.pageEditor.action.moveDown',
                                                                    )}
                                                                    data-test={`section-move-down-${idx}`}
                                                                    className="size-7 rounded-lg p-0"
                                                                >
                                                                    <ArrowDown className="size-3.5" />
                                                                </Button>
                                                            </div>

                                                            <div className="flex items-center gap-1">
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    disabled={
                                                                        !canToggleVisible
                                                                    }
                                                                    onClick={() =>
                                                                        handleToggleVisibility(
                                                                            section,
                                                                        )
                                                                    }
                                                                    aria-label={t(
                                                                        'admin.pageEditor.action.toggleVisible',
                                                                    )}
                                                                    title={t(
                                                                        'admin.pageEditor.action.toggleVisible',
                                                                    )}
                                                                    data-test={`section-toggle-visible-${idx}`}
                                                                    className="size-7 rounded-lg p-0"
                                                                >
                                                                    {section.is_visible ? (
                                                                        <Eye className="size-3.5" />
                                                                    ) : (
                                                                        <EyeOff className="size-3.5" />
                                                                    )}
                                                                </Button>

                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    disabled={
                                                                        !canDuplicate
                                                                    }
                                                                    onClick={() =>
                                                                        handleDuplicateSection(
                                                                            idx,
                                                                            section,
                                                                        )
                                                                    }
                                                                    aria-label={t(
                                                                        'admin.pageEditor.action.duplicate',
                                                                    )}
                                                                    title={t(
                                                                        'admin.pageEditor.action.duplicate',
                                                                    )}
                                                                    data-test={`section-duplicate-${idx}`}
                                                                    className="size-7 rounded-lg p-0"
                                                                >
                                                                    <Copy className="size-3.5" />
                                                                </Button>

                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    disabled={
                                                                        !canDelete
                                                                    }
                                                                    onClick={() =>
                                                                        setSectionPendingDelete(
                                                                            section,
                                                                        )
                                                                    }
                                                                    aria-label={t(
                                                                        'admin.pageEditor.action.delete',
                                                                    )}
                                                                    title={t(
                                                                        'admin.pageEditor.action.delete',
                                                                    )}
                                                                    data-test={`section-delete-${idx}`}
                                                                    className="size-7 rounded-lg p-0 text-muted-foreground hover:text-destructive"
                                                                >
                                                                    <Trash2 className="size-3.5" />
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    </li>
                                                );
                                            })}
                                        </ol>
                                    )}
                                </aside>

                                {/* Right Panel: Selected Section Typed Form */}
                                <div className="min-w-0 lg:col-span-7 xl:col-span-8">
                                    <PageSectionForm
                                        pageKey={page.key}
                                        section={selectedSection}
                                        sectionIndex={resolvedIndex}
                                        hasSections={sections.length > 0}
                                        mediaReferences={localMediaReferences}
                                        issues={
                                            selectedSection
                                                ? (validationResult
                                                      ?.sectionIssuesById[
                                                      selectedSection.id
                                                  ] ?? [])
                                                : []
                                        }
                                        onMediaResolved={handleMediaResolved}
                                        onChangeSection={handleChangeSection}
                                    />
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Add Section Dialog */}
            <Dialog open={addSectionOpen} onOpenChange={setAddSectionOpen}>
                <DialogContent
                    className="max-h-[85vh] overflow-y-auto sm:max-w-lg"
                    data-test="add-section-dialog"
                >
                    <DialogHeader>
                        <DialogTitle>
                            {t('admin.pageEditor.addSectionDialog.title')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('admin.pageEditor.addSectionDialog.desc', {
                                page: localizedTitle,
                            })}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-2.5 py-2 sm:grid-cols-2">
                        {availableAdditionalSections.map((type) => {
                            const typeKey = getSectionTypeLabelKey(type);
                            const defaultLayout =
                                ALLOWED_LAYOUTS_BY_TYPE[type][0];
                            const layoutKey =
                                getSectionLayoutLabelKey(defaultLayout);
                            const friendlyType = typeKey ? t(typeKey) : type;
                            const friendlyLayout = layoutKey
                                ? t(layoutKey)
                                : defaultLayout;

                            return (
                                <button
                                    key={type}
                                    type="button"
                                    onClick={() => handleAddSection(type)}
                                    data-test={`add-section-option-${type}`}
                                    className="flex flex-col items-start gap-1.5 rounded-2xl border border-border/80 bg-card p-3.5 text-left transition-all hover:border-brand-primary hover:bg-brand-primary/6 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                    <div className="flex w-full items-center justify-between gap-2">
                                        <span className="text-sm font-semibold text-foreground">
                                            {friendlyType}
                                        </span>
                                        <Plus className="size-4 shrink-0 text-brand-secondary dark:text-brand-primary" />
                                    </div>
                                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                        {type}
                                    </code>
                                    <span className="text-[11px] text-muted-foreground">
                                        {t(
                                            'admin.pageEditor.addSectionDialog.defaultLayout',
                                            {
                                                layout: friendlyLayout,
                                            },
                                        )}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setAddSectionOpen(false)}
                        >
                            {t('common.cancel')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Section Confirmation Dialog */}
            <Dialog
                open={sectionPendingDelete !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setSectionPendingDelete(null);
                    }
                }}
            >
                <DialogContent data-test="delete-section-dialog">
                    <DialogHeader>
                        <DialogTitle>
                            {t('admin.pageEditor.deleteSectionDialog.title')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('admin.pageEditor.deleteSectionDialog.desc', {
                                name: pendingDeleteName,
                            })}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setSectionPendingDelete(null)}
                            data-test="delete-section-cancel"
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleConfirmDeleteSection}
                            data-test="delete-section-confirm"
                        >
                            {t('admin.pageEditor.deleteSectionDialog.confirm')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Reset Local Changes Confirmation Dialog */}
            <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
                <DialogContent data-test="reset-changes-dialog">
                    <DialogHeader>
                        <DialogTitle>
                            {t('admin.pageEditor.resetDialog.title')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('admin.pageEditor.resetDialog.desc', {
                                page: localizedTitle,
                            })}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setResetDialogOpen(false)}
                            data-test="reset-changes-cancel"
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleConfirmResetLocal}
                            data-test="reset-changes-confirm"
                        >
                            {t('admin.pageEditor.resetDialog.confirm')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Unsaved Changes Navigation Guard Dialog */}
            <Dialog
                open={pendingLeaveVisit !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setPendingLeaveVisit(null);
                    }
                }}
            >
                <DialogContent data-test="unsaved-changes-dialog">
                    <DialogHeader>
                        <DialogTitle>
                            {t('admin.pageEditor.leaveDialog.title')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('admin.pageEditor.leaveDialog.desc', {
                                page: localizedTitle,
                            })}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setPendingLeaveVisit(null)}
                            data-test="unsaved-stay"
                        >
                            {t('admin.pageEditor.leaveDialog.stay')}
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleConfirmLeave}
                            data-test="unsaved-leave"
                        >
                            {t('admin.pageEditor.leaveDialog.leave')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
