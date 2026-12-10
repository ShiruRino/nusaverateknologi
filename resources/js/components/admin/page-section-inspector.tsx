import {
    Eye,
    EyeOff,
    FileText,
    Image as ImageIcon,
    Layers,
    Link2,
    Lock,
    ShieldCheck,
} from 'lucide-react';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import {
    getFixedPageTranslationKeys,
    useAdminI18n,
    type AdminTranslationKey,
} from '@/lib/admin-i18n';
import {
    extractSafeRichTextParagraphs,
    getSectionLayoutLabelKey,
    getSectionTypeLabelKey,
    isPlainRecord,
    readArrayValue,
    readBooleanValue,
    readNumberValue,
    readStringValue,
} from '@/lib/page-editor-utils';
import type {
    EditorMediaReference,
    EditorSectionEnvelope,
    FixedPageKey,
} from '@/types';

interface PageSectionInspectorProps {
    pageKey: FixedPageKey;
    essentialSection: string;
    section: EditorSectionEnvelope | null;
    sectionIndex: number;
    hasSections: boolean;
    mediaReferences: Record<string, EditorMediaReference>;
}

interface DetailField {
    label: string;
    value: string;
    mono?: boolean;
}

function MediaReferenceCard({
    mediaId,
    mediaReferences,
    altOverride,
}: {
    mediaId: number | null;
    mediaReferences: Record<string, EditorMediaReference>;
    altOverride?: string | null;
}) {
    const { t } = useAdminI18n();

    if (mediaId === null) {
        return null;
    }

    const media = mediaReferences[String(mediaId)];

    if (!media) {
        return (
            <div className="flex items-center gap-3 rounded-xl border border-border/75 bg-muted/35 p-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <ImageIcon className="size-4" />
                </span>
                <div className="min-w-0 text-xs">
                    <p className="font-medium text-foreground">
                        {t('admin.pageEditor.field.mediaMissing', {
                            id: mediaId,
                        })}
                    </p>
                    {altOverride ? (
                        <p className="truncate text-muted-foreground">
                            {t('admin.pageEditor.prop.altText')}: {altOverride}
                        </p>
                    ) : null}
                </div>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-3 rounded-xl border border-border/75 bg-muted/35 p-2.5">
            <div className="size-12 shrink-0 overflow-hidden rounded-lg border border-border/70 bg-background">
                <img
                    src={media.url}
                    alt={altOverride ?? media.alt_text}
                    className="size-full object-cover"
                    loading="lazy"
                />
            </div>
            <div className="min-w-0 flex-1 space-y-0.5 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-semibold text-foreground">
                        {media.original_name}
                    </span>
                    <code className="rounded bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        #{media.id}
                    </code>
                </div>
                <p className="truncate text-muted-foreground">
                    {altOverride ?? media.alt_text}
                </p>
            </div>
        </div>
    );
}

function CtaBadge({
    label,
    url,
    prefix,
}: {
    label: string;
    url: string;
    prefix: string;
}) {
    return (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/75 bg-background/70 px-3 py-2 text-xs">
            <span className="font-medium text-muted-foreground">{prefix}:</span>
            <span className="font-semibold text-foreground">{label}</span>
            <code className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                {url}
            </code>
        </div>
    );
}

function FieldGrid({ fields }: { fields: DetailField[] }) {
    if (fields.length === 0) {
        return null;
    }

    return (
        <dl className="grid gap-3 sm:grid-cols-2">
            {fields.map((field) => (
                <div
                    key={field.label}
                    className="rounded-xl border border-border/70 bg-muted/25 p-3"
                >
                    <dt className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {field.label}
                    </dt>
                    <dd
                        className={
                            field.mono
                                ? 'mt-1 font-mono text-xs break-all text-foreground'
                                : 'mt-1 text-sm leading-relaxed break-words whitespace-pre-line text-foreground'
                        }
                    >
                        {field.value}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

export function PageSectionInspector({
    pageKey,
    essentialSection,
    section,
    sectionIndex,
    hasSections,
    mediaReferences,
}: PageSectionInspectorProps) {
    const { t } = useAdminI18n();

    if (!hasSections) {
        return (
            <div
                className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-border bg-card px-6 py-16 text-center"
                data-test="editor-section-empty"
            >
                <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                    <Layers className="size-5" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-foreground">
                    {t('admin.pageEditor.emptySectionsTitle')}
                </h3>
                <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                    {t('admin.pageEditor.emptySectionsDesc')}
                </p>
            </div>
        );
    }

    if (!section) {
        return (
            <div
                className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-border bg-card px-6 py-16 text-center"
                data-test="editor-no-selection"
            >
                <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                    <FileText className="size-5" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-foreground">
                    {t('admin.pageEditor.noSelectionTitle')}
                </h3>
                <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                    {t('admin.pageEditor.noSelectionDesc')}
                </p>
            </div>
        );
    }

    const typeKey = getSectionTypeLabelKey(section.type);
    const layoutKey = getSectionLayoutLabelKey(section.layout);
    const friendlyType = typeKey ? t(typeKey) : section.type;
    const friendlyLayout = layoutKey ? t(layoutKey) : section.layout || '—';
    const isEssential = section.type === essentialSection;
    const pageKeys = getFixedPageTranslationKeys(pageKey);
    const localizedPageName = pageKeys ? t(pageKeys.titleKey) : pageKey;

    const data = isPlainRecord(section.data) ? section.data : {};

    const addIfPresent = (
        target: DetailField[],
        labelKey: AdminTranslationKey,
        rawValue: unknown,
        mono = false,
    ) => {
        const str = readStringValue(rawValue);
        if (str !== null) {
            target.push({ label: t(labelKey), value: str, mono });
        }
    };

    const coreFields: DetailField[] = [];
    addIfPresent(coreFields, 'admin.pageEditor.prop.title', data.title);
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.titleHighlight',
        data.title_highlight,
    );
    addIfPresent(coreFields, 'admin.pageEditor.prop.subtitle', data.subtitle);
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.subheading',
        data.subheading,
    );
    addIfPresent(coreFields, 'admin.pageEditor.prop.heading', data.heading);
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.titleHighlight',
        data.heading_highlight,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.description',
        data.description,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.sectionTitle',
        data.section_title,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.titleHighlight',
        data.section_title_highlight,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.sectionDescription',
        data.section_description,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.introHeading',
        data.intro_heading,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.introHighlight',
        data.intro_highlight,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.visionTitle',
        data.vision_title,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.visionIcon',
        data.vision_icon,
        true,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.visionText',
        data.vision_text,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.missionTitle',
        data.mission_title,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.missionIcon',
        data.mission_icon,
        true,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.frontTitle',
        data.front_title,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.focusLabel',
        data.focus_label,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.focusText',
        data.focus_text,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.openFormLabel',
        data.open_form_label,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.formTitle',
        data.form_title,
    );
    addIfPresent(
        coreFields,
        'admin.pageEditor.prop.submitLabel',
        data.submit_label,
    );
    addIfPresent(coreFields, 'admin.pageEditor.prop.formNote', data.form_note);

    const autoplayMs = readNumberValue(data.autoplay_ms);
    if (autoplayMs !== null) {
        coreFields.push({
            label: t('admin.pageEditor.prop.autoplayMs'),
            value: `${autoplayMs} ms`,
            mono: true,
        });
    }

    const showCodePanel = readBooleanValue(data.show_code_panel);
    if (showCodePanel !== null) {
        coreFields.push({
            label: t('admin.pageEditor.prop.showCodePanel'),
            value: showCodePanel ? t('common.yes') : t('common.no'),
        });
    }

    const showMap = readBooleanValue(data.show_map);
    if (showMap !== null) {
        coreFields.push({
            label: t('admin.pageEditor.prop.showMap'),
            value: showMap ? t('common.yes') : t('common.no'),
        });
    }

    const locationLabel = readStringValue(data.location_badge_label);
    const locationUrl = readStringValue(data.location_badge_url);
    if (locationLabel !== null) {
        coreFields.push({
            label: t('admin.pageEditor.prop.locationBadge'),
            value: locationUrl
                ? `${locationLabel} (${locationUrl})`
                : locationLabel,
        });
    }

    const coordLat = readStringValue(data.coordinate_lat);
    const coordLng = readStringValue(data.coordinate_lng);
    if (coordLat !== null || coordLng !== null) {
        coreFields.push({
            label: t('admin.pageEditor.prop.coordinates'),
            value: `${coordLat ?? '—'}, ${coordLng ?? '—'}`,
            mono: true,
        });
    }

    const exploreLabel = readStringValue(data.explore_label);
    const exploreUrl = readStringValue(data.explore_url);
    if (exploreLabel !== null || exploreUrl !== null) {
        coreFields.push({
            label: t('admin.pageEditor.prop.exploreLink'),
            value: `${exploreLabel ?? '—'} (${exploreUrl ?? '—'})`,
        });
    }

    const buttonLabel = readStringValue(data.button_label);
    const buttonUrl = readStringValue(data.button_url);

    const sectionMediaId =
        readNumberValue(data.background_media_id) ??
        readNumberValue(data.image_media_id) ??
        readNumberValue(data.media_id);
    const sectionMediaAlt =
        readStringValue(data.background_alt) ??
        readStringValue(data.image_alt) ??
        readStringValue(data.media_alt);

    const bodyHtml = readStringValue(data.body_html);
    const bodyParagraphs = bodyHtml
        ? extractSafeRichTextParagraphs(bodyHtml)
        : [];

    const sectionCta = isPlainRecord(data.cta) ? data.cta : null;

    const slides = readArrayValue(data.slides).filter(isPlainRecord);
    const items = readArrayValue(data.items).filter(isPlainRecord);
    const missionItems = readArrayValue(data.mission_items).filter(
        isPlainRecord,
    );
    const photos = readArrayValue(data.photos).filter(isPlainRecord);

    const hasExplicitSlidesArray = Array.isArray(data.slides);
    const hasExplicitItemsArray = Array.isArray(data.items);
    const hasExplicitMissionItemsArray = Array.isArray(data.mission_items);
    const hasExplicitPhotosArray = Array.isArray(data.photos);

    return (
        <section
            aria-labelledby="inspector-section-heading"
            data-test="editor-section-inspector"
            className="flex flex-col gap-5 rounded-[20px] border border-border/80 bg-card p-5 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] sm:p-6 dark:shadow-none"
        >
            {/* Section Identity Header */}
            <div className="flex flex-col gap-3 border-b border-border/75 pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground tabular-nums">
                            {t('admin.pageEditor.sectionOrder', {
                                index: String(sectionIndex + 1).padStart(
                                    2,
                                    '0',
                                ),
                            })}
                        </span>
                        <AdminStatusBadge tone="neutral">
                            {t('admin.pageEditor.inspectorReadOnlyBadge')}
                        </AdminStatusBadge>
                    </div>
                    <h2
                        id="inspector-section-heading"
                        className="text-xl font-bold tracking-tight text-foreground"
                    >
                        {friendlyType}
                    </h2>
                    <p className="font-mono text-xs break-all text-muted-foreground">
                        {t('admin.pageEditor.field.sectionId')}:{' '}
                        {section.id || '—'}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {isEssential ? (
                        <AdminStatusBadge tone="brand">
                            <Lock className="size-3" />
                            {t('admin.pageEditor.essentialBadge')}
                        </AdminStatusBadge>
                    ) : null}
                    <AdminStatusBadge
                        tone={section.is_visible ? 'ready' : 'neutral'}
                    >
                        {section.is_visible ? (
                            <Eye className="size-3" />
                        ) : (
                            <EyeOff className="size-3" />
                        )}
                        {section.is_visible
                            ? t('admin.pageEditor.visibleBadge')
                            : t('admin.pageEditor.hiddenBadge')}
                    </AdminStatusBadge>
                </div>
            </div>

            {/* Protected Essential Rule Banner */}
            {isEssential ? (
                <div className="flex items-start gap-3 rounded-2xl border border-brand-primary/25 bg-accent/60 p-3.5 dark:bg-accent/40">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-primary" />
                    <p className="text-xs leading-relaxed text-foreground">
                        {t('admin.pageEditor.essentialProtectionNote', {
                            page: localizedPageName,
                        })}
                    </p>
                </div>
            ) : null}

            {/* Envelope Attributes */}
            <dl className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-border/75 bg-background/70 p-3">
                    <dt className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t('admin.pageEditor.field.sectionType')}
                    </dt>
                    <dd className="mt-1 flex flex-wrap items-center gap-1.5 text-sm font-semibold text-foreground">
                        <span>{friendlyType}</span>
                        <code className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-normal text-muted-foreground">
                            {section.type}
                        </code>
                    </dd>
                </div>

                <div className="rounded-xl border border-border/75 bg-background/70 p-3">
                    <dt className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t('admin.pageEditor.field.layoutVariant')}
                    </dt>
                    <dd className="mt-1 flex flex-wrap items-center gap-1.5 text-sm font-semibold text-foreground">
                        <span>{friendlyLayout}</span>
                        {section.layout ? (
                            <code className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-normal text-muted-foreground">
                                {section.layout}
                            </code>
                        ) : null}
                    </dd>
                </div>

                <div className="rounded-xl border border-border/75 bg-background/70 p-3">
                    <dt className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t('admin.pageEditor.field.visibility')}
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-foreground">
                        {section.is_visible
                            ? t('admin.pageEditor.visibleBadge')
                            : t('admin.pageEditor.hiddenBadge')}
                    </dd>
                </div>
            </dl>

            {/* Core Section Fields & Media */}
            {(coreFields.length > 0 ||
                sectionMediaId !== null ||
                bodyParagraphs.length > 0 ||
                (buttonLabel && buttonUrl) ||
                sectionCta) && (
                <div className="space-y-3">
                    <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        {t('admin.pageEditor.field.configuration')}
                    </h3>

                    <FieldGrid fields={coreFields} />

                    {sectionMediaId !== null ? (
                        <div className="space-y-1.5">
                            <p className="text-xs font-medium text-muted-foreground">
                                {t('admin.pageEditor.field.mediaRef')}
                            </p>
                            <MediaReferenceCard
                                mediaId={sectionMediaId}
                                mediaReferences={mediaReferences}
                                altOverride={sectionMediaAlt}
                            />
                        </div>
                    ) : null}

                    {buttonLabel && buttonUrl ? (
                        <CtaBadge
                            prefix={t('admin.pageEditor.field.cta')}
                            label={buttonLabel}
                            url={buttonUrl}
                        />
                    ) : null}

                    {sectionCta &&
                    readStringValue(sectionCta.label) &&
                    readStringValue(sectionCta.url) ? (
                        <CtaBadge
                            prefix={t('admin.pageEditor.field.cta')}
                            label={String(sectionCta.label)}
                            url={String(sectionCta.url)}
                        />
                    ) : null}

                    {bodyParagraphs.length > 0 ? (
                        <div className="space-y-2 rounded-xl border border-border/70 bg-muted/25 p-3.5">
                            <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                {t('admin.pageEditor.field.richTextPreview')}
                            </p>
                            <div className="space-y-2 text-sm leading-relaxed text-foreground">
                                {bodyParagraphs.map((paragraph, idx) => (
                                    <p key={idx}>{paragraph}</p>
                                ))}
                            </div>
                        </div>
                    ) : null}
                </div>
            )}

            {/* Hero Slides */}
            {hasExplicitSlidesArray ? (
                <div className="space-y-3">
                    <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        {t('admin.pageEditor.field.slides', {
                            count: slides.length,
                        })}
                    </h3>

                    {slides.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                            {t('admin.pageEditor.field.emptyItems')}
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {slides.map((slide, idx) => {
                                const slideActive =
                                    readBooleanValue(slide.is_active) ?? true;
                                const slideTitle = readStringValue(slide.title);
                                const slideHighlight = readStringValue(
                                    slide.title_highlight,
                                );
                                const slideSubtitle = readStringValue(
                                    slide.subtitle,
                                );
                                const slideEyebrow = readStringValue(
                                    slide.eyebrow,
                                );
                                const bgId = readNumberValue(
                                    slide.background_media_id,
                                );
                                const bgAlt = readStringValue(
                                    slide.background_alt,
                                );
                                const primaryCta = isPlainRecord(
                                    slide.primary_cta,
                                )
                                    ? slide.primary_cta
                                    : null;
                                const secondaryCta = isPlainRecord(
                                    slide.secondary_cta,
                                )
                                    ? slide.secondary_cta
                                    : null;

                                return (
                                    <div
                                        key={
                                            readStringValue(slide.id) ??
                                            `slide-${idx}`
                                        }
                                        className="space-y-3 rounded-2xl border border-border/80 bg-background/60 p-4"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="inline-flex size-6 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground tabular-nums">
                                                    {idx + 1}
                                                </span>
                                                {slideEyebrow ? (
                                                    <span className="text-xs font-medium text-brand-secondary dark:text-brand-primary">
                                                        {slideEyebrow}
                                                    </span>
                                                ) : null}
                                            </div>
                                            <AdminStatusBadge
                                                tone={
                                                    slideActive
                                                        ? 'ready'
                                                        : 'neutral'
                                                }
                                            >
                                                {slideActive
                                                    ? t('common.active')
                                                    : t('common.inactive')}
                                            </AdminStatusBadge>
                                        </div>

                                        {slideTitle || slideHighlight ? (
                                            <p className="text-sm font-semibold text-foreground">
                                                {slideTitle ?? ''}{' '}
                                                {slideHighlight ? (
                                                    <span className="text-brand-secondary dark:text-brand-primary">
                                                        {slideHighlight}
                                                    </span>
                                                ) : null}
                                            </p>
                                        ) : null}

                                        {slideSubtitle ? (
                                            <p className="text-xs leading-relaxed text-muted-foreground">
                                                {slideSubtitle}
                                            </p>
                                        ) : null}

                                        {bgId !== null ? (
                                            <MediaReferenceCard
                                                mediaId={bgId}
                                                mediaReferences={
                                                    mediaReferences
                                                }
                                                altOverride={bgAlt}
                                            />
                                        ) : null}

                                        {(primaryCta || secondaryCta) && (
                                            <div className="flex flex-wrap gap-2">
                                                {primaryCta &&
                                                readStringValue(
                                                    primaryCta.label,
                                                ) &&
                                                readStringValue(
                                                    primaryCta.url,
                                                ) ? (
                                                    <CtaBadge
                                                        prefix={t(
                                                            'admin.pageEditor.field.primaryCta',
                                                        )}
                                                        label={String(
                                                            primaryCta.label,
                                                        )}
                                                        url={String(
                                                            primaryCta.url,
                                                        )}
                                                    />
                                                ) : null}
                                                {secondaryCta &&
                                                readStringValue(
                                                    secondaryCta.label,
                                                ) &&
                                                readStringValue(
                                                    secondaryCta.url,
                                                ) ? (
                                                    <CtaBadge
                                                        prefix={t(
                                                            'admin.pageEditor.field.secondaryCta',
                                                        )}
                                                        label={String(
                                                            secondaryCta.label,
                                                        )}
                                                        url={String(
                                                            secondaryCta.url,
                                                        )}
                                                    />
                                                ) : null}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            ) : null}

            {/* Generic Repeatable Items */}
            {hasExplicitItemsArray ? (
                <div className="space-y-3">
                    <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        {t('admin.pageEditor.field.repeatableItems', {
                            count: items.length,
                        })}
                    </h3>

                    {items.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                            {t('admin.pageEditor.field.emptyItems')}
                        </p>
                    ) : (
                        <div className="grid gap-3 md:grid-cols-2">
                            {items.map((item, idx) => {
                                const isActive =
                                    readBooleanValue(item.is_active) ?? true;
                                const heading =
                                    readStringValue(item.title) ??
                                    readStringValue(item.name) ??
                                    readStringValue(item.label) ??
                                    `#${idx + 1}`;
                                const category = readStringValue(item.category);
                                const description = readStringValue(
                                    item.description,
                                );
                                const iconKey = readStringValue(item.icon);
                                const url = readStringValue(item.url);
                                const mediaId =
                                    readNumberValue(item.icon_media_id) ??
                                    readNumberValue(item.thumbnail_media_id) ??
                                    readNumberValue(item.logo_media_id) ??
                                    readNumberValue(item.media_id);
                                const mediaAlt =
                                    readStringValue(item.icon_alt) ??
                                    readStringValue(item.thumbnail_alt) ??
                                    readStringValue(item.logo_alt) ??
                                    readStringValue(item.alt);

                                return (
                                    <div
                                        key={
                                            readStringValue(item.id) ??
                                            `item-${idx}`
                                        }
                                        className="flex flex-col justify-between gap-2.5 rounded-2xl border border-border/80 bg-background/60 p-3.5"
                                    >
                                        <div className="space-y-1.5">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    {category ? (
                                                        <p className="text-[11px] font-medium text-brand-secondary dark:text-brand-primary">
                                                            {category}
                                                        </p>
                                                    ) : null}
                                                    <p className="text-sm font-semibold break-words text-foreground">
                                                        {idx + 1}. {heading}
                                                    </p>
                                                </div>
                                                <AdminStatusBadge
                                                    tone={
                                                        isActive
                                                            ? 'ready'
                                                            : 'neutral'
                                                    }
                                                >
                                                    {isActive
                                                        ? t('common.active')
                                                        : t('common.inactive')}
                                                </AdminStatusBadge>
                                            </div>

                                            {description ? (
                                                <p className="text-xs leading-relaxed text-muted-foreground">
                                                    {description}
                                                </p>
                                            ) : null}
                                        </div>

                                        <div className="space-y-2">
                                            {mediaId !== null ? (
                                                <MediaReferenceCard
                                                    mediaId={mediaId}
                                                    mediaReferences={
                                                        mediaReferences
                                                    }
                                                    altOverride={mediaAlt}
                                                />
                                            ) : null}

                                            {(iconKey || url) && (
                                                <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                                                    {iconKey ? (
                                                        <code className="rounded bg-muted px-1.5 py-0.5">
                                                            {t(
                                                                'admin.pageEditor.prop.icon',
                                                            )}
                                                            : {iconKey}
                                                        </code>
                                                    ) : null}
                                                    {url ? (
                                                        <span className="inline-flex items-center gap-1 break-all">
                                                            <Link2 className="size-3 shrink-0" />
                                                            {url}
                                                        </span>
                                                    ) : null}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            ) : null}

            {/* Mission Items */}
            {hasExplicitMissionItemsArray ? (
                <div className="space-y-3">
                    <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        {t('admin.pageEditor.field.missionItems', {
                            count: missionItems.length,
                        })}
                    </h3>
                    <div className="space-y-2">
                        {missionItems.map((item, idx) => {
                            const isActive =
                                readBooleanValue(item.is_active) ?? true;
                            const rawText = readStringValue(item.text_html);
                            const plainText = rawText
                                ? extractSafeRichTextParagraphs(rawText).join(
                                      ' ',
                                  )
                                : '—';

                            return (
                                <div
                                    key={
                                        readStringValue(item.id) ??
                                        `mission-${idx}`
                                    }
                                    className="flex items-start justify-between gap-3 rounded-xl border border-border/75 bg-background/60 p-3 text-xs"
                                >
                                    <p className="leading-relaxed text-foreground">
                                        <span className="mr-1.5 font-semibold text-muted-foreground">
                                            {idx + 1}.
                                        </span>
                                        {plainText}
                                    </p>
                                    <AdminStatusBadge
                                        tone={isActive ? 'ready' : 'neutral'}
                                    >
                                        {isActive
                                            ? t('common.active')
                                            : t('common.inactive')}
                                    </AdminStatusBadge>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : null}

            {/* Supporting Photos */}
            {hasExplicitPhotosArray ? (
                <div className="space-y-3">
                    <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        {t('admin.pageEditor.field.photos', {
                            count: photos.length,
                        })}
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {photos.map((photo, idx) => {
                            const isActive =
                                readBooleanValue(photo.is_active) ?? true;
                            const mediaId = readNumberValue(photo.media_id);
                            const alt = readStringValue(photo.alt);

                            return (
                                <div
                                    key={
                                        readStringValue(photo.id) ??
                                        `photo-${idx}`
                                    }
                                    className="space-y-2 rounded-xl border border-border/75 bg-background/60 p-3"
                                >
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                        <span className="font-medium text-muted-foreground">
                                            #{idx + 1}
                                        </span>
                                        <AdminStatusBadge
                                            tone={
                                                isActive ? 'ready' : 'neutral'
                                            }
                                        >
                                            {isActive
                                                ? t('common.active')
                                                : t('common.inactive')}
                                        </AdminStatusBadge>
                                    </div>
                                    <MediaReferenceCard
                                        mediaId={mediaId}
                                        mediaReferences={mediaReferences}
                                        altOverride={alt}
                                    />
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : null}

            {/* Fallback when custom/minimal section only has unmapped keys */}
            {coreFields.length === 0 &&
            sectionMediaId === null &&
            bodyParagraphs.length === 0 &&
            !hasExplicitSlidesArray &&
            !hasExplicitItemsArray &&
            !hasExplicitMissionItemsArray &&
            !hasExplicitPhotosArray ? (
                <div className="space-y-2">
                    <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        {t('admin.pageEditor.field.rawDataFallback')}
                    </h3>
                    <pre className="max-h-72 overflow-auto rounded-xl border border-border/75 bg-muted/40 p-3.5 text-xs text-foreground">
                        {JSON.stringify(data, null, 2)}
                    </pre>
                </div>
            ) : null}

            {/* Foundation Footer Note */}
            <div className="rounded-xl border border-border/70 bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
                {t('admin.pageEditor.inspectorFooterNote')}
            </div>
        </section>
    );
}
