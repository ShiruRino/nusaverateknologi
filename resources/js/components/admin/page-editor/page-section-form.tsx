import {
    AlertCircle,
    CheckCircle2,
    Eye,
    EyeOff,
    FileText,
    Info,
    Layers,
    Lock,
    Plus,
    ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import {
    CtaFieldGroup,
    FieldWrapper,
    findFieldIssue,
    formatValidationIssue,
    MediaFieldControl,
    NumberFieldControl,
    RestrictedRichTextField,
    TextFieldControl,
} from '@/components/admin/page-editor/editor-field-primitives';
import { RepeatableItemCard } from '@/components/admin/page-editor/repeatable-item-card';
import {
    MissionIcon,
    ServiceIcon,
    VisionIcon,
    WorkProcessIcon,
} from '@/components/public/public-icon';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { getFixedPageTranslationKeys, useAdminI18n } from '@/lib/admin-i18n';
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
import {
    ALLOWED_LAYOUTS_BY_TYPE,
    canToggleSectionVisibility,
    createDefaultAdvantageItem,
    createDefaultClientItem,
    createDefaultCompanyValueItem,
    createDefaultCompanyValuePhoto,
    createDefaultHeroSlide,
    createDefaultMissionItem,
    createDefaultPortfolioItem,
    createDefaultServiceItem,
    createDefaultTechStackItem,
    createDefaultWorkProcessItem,
    duplicateRepeatableItem,
    isEssentialSection,
    isKnownSectionType,
    MISSION_ICON_OPTIONS,
    moveArrayItem,
    REPEATABLE_ARRAY_LIMITS,
    SERVICE_ICON_OPTIONS,
    type ValidationIssue,
    VISION_ICON_OPTIONS,
    WORK_PROCESS_ICON_OPTIONS,
} from '@/lib/page-section-registry';
import type {
    EditorMediaReference,
    EditorSectionEnvelope,
    FixedPageKey,
    MediaPickerItem,
} from '@/types';
import type {
    MissionIconKey,
    ServiceIconKey,
    VisionIconKey,
    WorkProcessIconKey,
} from '@/types/cms';

interface PageSectionFormProps {
    pageKey: FixedPageKey;
    section: EditorSectionEnvelope | null;
    sectionIndex: number;
    hasSections: boolean;
    mediaReferences: Record<string, EditorMediaReference>;
    issues: ValidationIssue[];
    onMediaResolved: (media: MediaPickerItem) => void;
    onChangeSection: (nextSection: EditorSectionEnvelope) => void;
}

function nullableInput(value: string): string | null {
    return value === '' ? null : value;
}

function countPrefixIssues(
    issues: readonly ValidationIssue[],
    prefix: string,
): number {
    return issues.filter(
        (issue) =>
            issue.field === prefix || issue.field.startsWith(`${prefix}.`),
    ).length;
}

export function PageSectionForm({
    pageKey,
    section,
    sectionIndex,
    hasSections,
    mediaReferences,
    issues,
    onMediaResolved,
    onChangeSection,
}: PageSectionFormProps) {
    const { t } = useAdminI18n();
    const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
    const [showHeroExtras, setShowHeroExtras] = useState(false);

    useEffect(() => {
        if (!section || !isPlainRecord(section.data)) {
            return;
        }

        const candidateArrays = [
            ...readArrayValue(section.data.slides),
            ...readArrayValue(section.data.items),
            ...readArrayValue(section.data.mission_items),
            ...readArrayValue(section.data.photos),
        ];
        const candidateIds = candidateArrays
            .filter(isPlainRecord)
            .map((item) => item.id)
            .filter((id): id is string => typeof id === 'string' && id !== '');

        if (candidateIds.length > 0) {
            setExpandedIds((prev) => {
                if (candidateIds.some((id) => prev[id])) {
                    return prev;
                }

                return {
                    ...prev,
                    [candidateIds[0]]: true,
                };
            });
        }
    }, [section?.id]);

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
    const friendlyType = typeKey ? t(typeKey) : section.type;
    const isEssential = isEssentialSection(pageKey, section.type);
    const canToggleVisible = canToggleSectionVisibility(pageKey, section.type);
    const pageKeys = getFixedPageTranslationKeys(pageKey);
    const localizedPageName = pageKeys ? t(pageKeys.titleKey) : pageKey;

    const allowedLayouts = isKnownSectionType(section.type)
        ? ALLOWED_LAYOUTS_BY_TYPE[section.type]
        : [section.layout];

    const data = isPlainRecord(section.data) ? section.data : {};

    const updateData = (patch: Record<string, unknown>) => {
        onChangeSection({
            ...section,
            data: {
                ...data,
                ...patch,
            },
        });
    };

    const updateRepeatableArray = (
        arrayKey: 'slides' | 'items' | 'mission_items' | 'photos',
        nextArray: Record<string, unknown>[],
    ) => {
        updateData({ [arrayKey]: nextArray });
    };

    const toggleExpand = (itemId: string) => {
        setExpandedIds((prev) => ({
            ...prev,
            [itemId]: !prev[itemId],
        }));
    };

    const expandItem = (itemId: string) => {
        setExpandedIds((prev) => ({
            ...prev,
            [itemId]: true,
        }));
    };

    const renderSectionHeaderFields = (options?: {
        titleField?: string;
        highlightField?: string;
        descField?: string;
        titleMax?: number;
        highlightMax?: number;
        descMax?: number;
    }) => {
        const titleField = options?.titleField ?? 'title';
        const highlightField = options?.highlightField ?? 'title_highlight';
        const descField = options?.descField ?? 'description';
        const titleMax = options?.titleMax ?? 80;
        const highlightMax = options?.highlightMax ?? 60;
        const descMax = options?.descMax ?? 300;

        return (
            <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                    <TextFieldControl
                        label={t('admin.pageEditor.prop.title')}
                        value={
                            typeof data[titleField] === 'string'
                                ? (data[titleField] as string)
                                : ''
                        }
                        maxLength={titleMax}
                        issue={findFieldIssue(issues, titleField)}
                        dataTest={`field-${titleField}`}
                        onChange={(val) => updateData({ [titleField]: val })}
                    />
                    <TextFieldControl
                        label={t('admin.pageEditor.prop.titleHighlight')}
                        value={
                            typeof data[highlightField] === 'string'
                                ? (data[highlightField] as string)
                                : ''
                        }
                        maxLength={highlightMax}
                        optional
                        issue={findFieldIssue(issues, highlightField)}
                        dataTest={`field-${highlightField}`}
                        onChange={(val) =>
                            updateData({
                                [highlightField]: nullableInput(val),
                            })
                        }
                    />
                </div>
                <TextFieldControl
                    label={t('admin.pageEditor.prop.description')}
                    value={
                        typeof data[descField] === 'string'
                            ? (data[descField] as string)
                            : ''
                    }
                    maxLength={descMax}
                    optional
                    multiline
                    rows={2}
                    issue={findFieldIssue(issues, descField)}
                    dataTest={`field-${descField}`}
                    onChange={(val) =>
                        updateData({ [descField]: nullableInput(val) })
                    }
                />
            </div>
        );
    };

    const renderRepeatableListHeader = (
        title: string,
        count: number,
        max: number,
        addLabel: string,
        onAdd: () => void,
        dataTest: string,
    ) => (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/75 pt-4">
            <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    {title}
                </h3>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                    {t('admin.pageEditor.form.limitLabel', { max })}
                </span>
            </div>

            <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={count >= max}
                onClick={onAdd}
                data-test={dataTest}
                className="h-8 rounded-full px-3 text-xs font-semibold"
            >
                <Plus className="size-3.5" />
                {addLabel}
            </Button>
        </div>
    );

    const renderBody = () => {
        switch (section.type) {
            case 'hero_carousel': {
                const slides = readArrayValue(data.slides).filter(
                    isPlainRecord,
                );
                const activeCount = slides.filter(
                    (slide) => readBooleanValue(slide.is_active) ?? true,
                ).length;
                const limits = REPEATABLE_ARRAY_LIMITS['hero_carousel.slides'];
                const slidesIssue = findFieldIssue(issues, 'slides');

                return (
                    <div className="space-y-5">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <NumberFieldControl
                                label={t('admin.pageEditor.prop.autoplayMs')}
                                value={
                                    readNumberValue(data.autoplay_ms) ?? 4500
                                }
                                min={0}
                                max={15000}
                                step={250}
                                issue={findFieldIssue(issues, 'autoplay_ms')}
                                dataTest="field-autoplay_ms"
                                onChange={(val) =>
                                    updateData({ autoplay_ms: val })
                                }
                            />

                            <div className="flex items-end pb-1.5">
                                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border/75 bg-muted/20 px-3.5 py-2.5 text-xs font-medium text-foreground">
                                    <Checkbox
                                        checked={
                                            readBooleanValue(
                                                data.show_code_panel,
                                            ) ?? true
                                        }
                                        data-test="field-show_code_panel"
                                        onCheckedChange={(checked) =>
                                            updateData({
                                                show_code_panel:
                                                    checked === true,
                                            })
                                        }
                                    />
                                    <span>
                                        {t(
                                            'admin.pageEditor.prop.showCodePanel',
                                        )}
                                    </span>
                                </label>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <TextFieldControl
                                label={t(
                                    'admin.pageEditor.prop.locationBadgeLabel',
                                )}
                                value={
                                    typeof data.location_badge_label ===
                                    'string'
                                        ? data.location_badge_label
                                        : ''
                                }
                                maxLength={60}
                                optional
                                issue={findFieldIssue(
                                    issues,
                                    'location_badge_label',
                                )}
                                dataTest="field-location_badge_label"
                                onChange={(val) =>
                                    updateData({
                                        location_badge_label:
                                            nullableInput(val),
                                    })
                                }
                            />
                            <TextFieldControl
                                label={t(
                                    'admin.pageEditor.prop.locationBadgeUrl',
                                )}
                                value={
                                    typeof data.location_badge_url === 'string'
                                        ? data.location_badge_url
                                        : ''
                                }
                                maxLength={255}
                                optional
                                hint={t('admin.pageEditor.form.safeUrlHint')}
                                issue={findFieldIssue(
                                    issues,
                                    'location_badge_url',
                                )}
                                dataTest="field-location_badge_url"
                                onChange={(val) =>
                                    updateData({
                                        location_badge_url: nullableInput(val),
                                    })
                                }
                            />
                        </div>

                        <div className="rounded-2xl border border-border/75 bg-muted/15 p-3.5">
                            <button
                                type="button"
                                onClick={() => setShowHeroExtras((v) => !v)}
                                className="flex w-full items-center justify-between text-left text-xs font-semibold text-foreground"
                            >
                                <span>
                                    {t('admin.pageEditor.form.heroExtrasTitle')}
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                    {showHeroExtras ? '−' : '+'}
                                </span>
                            </button>

                            {showHeroExtras ? (
                                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                    <TextFieldControl
                                        label={t(
                                            'admin.pageEditor.prop.coordinateLat',
                                        )}
                                        value={
                                            typeof data.coordinate_lat ===
                                            'string'
                                                ? data.coordinate_lat
                                                : ''
                                        }
                                        maxLength={30}
                                        optional
                                        dataTest="field-coordinate_lat"
                                        onChange={(val) =>
                                            updateData({
                                                coordinate_lat:
                                                    nullableInput(val),
                                            })
                                        }
                                    />
                                    <TextFieldControl
                                        label={t(
                                            'admin.pageEditor.prop.coordinateLng',
                                        )}
                                        value={
                                            typeof data.coordinate_lng ===
                                            'string'
                                                ? data.coordinate_lng
                                                : ''
                                        }
                                        maxLength={30}
                                        optional
                                        dataTest="field-coordinate_lng"
                                        onChange={(val) =>
                                            updateData({
                                                coordinate_lng:
                                                    nullableInput(val),
                                            })
                                        }
                                    />
                                    <TextFieldControl
                                        label={t(
                                            'admin.pageEditor.prop.exploreLabel',
                                        )}
                                        value={
                                            typeof data.explore_label ===
                                            'string'
                                                ? data.explore_label
                                                : ''
                                        }
                                        maxLength={60}
                                        optional
                                        dataTest="field-explore_label"
                                        onChange={(val) =>
                                            updateData({
                                                explore_label:
                                                    nullableInput(val),
                                            })
                                        }
                                    />
                                    <TextFieldControl
                                        label={t(
                                            'admin.pageEditor.prop.exploreUrl',
                                        )}
                                        value={
                                            typeof data.explore_url === 'string'
                                                ? data.explore_url
                                                : ''
                                        }
                                        maxLength={255}
                                        optional
                                        issue={findFieldIssue(
                                            issues,
                                            'explore_url',
                                        )}
                                        dataTest="field-explore_url"
                                        onChange={(val) =>
                                            updateData({
                                                explore_url: nullableInput(val),
                                            })
                                        }
                                    />
                                </div>
                            ) : null}
                        </div>

                        {renderRepeatableListHeader(
                            t('admin.pageEditor.field.slides', {
                                count: slides.length,
                            }),
                            slides.length,
                            limits.max,
                            t('admin.pageEditor.action.addSlide'),
                            () => {
                                const nextItem = createDefaultHeroSlide();
                                updateRepeatableArray('slides', [
                                    ...slides,
                                    nextItem,
                                ]);
                                expandItem(nextItem.id as string);
                            },
                            'add-hero-slide',
                        )}

                        {slidesIssue ? (
                            <p className="text-xs font-medium text-destructive">
                                {formatValidationIssue(slidesIssue, t)}
                            </p>
                        ) : null}

                        <div className="space-y-3">
                            {slides.map((slide, idx) => {
                                const slideId =
                                    readStringValue(slide.id) ?? `slide-${idx}`;
                                const isActive =
                                    readBooleanValue(slide.is_active) ?? true;
                                const isLastActive =
                                    isActive && activeCount <= 1;
                                const updateSlide = (
                                    patch: Record<string, unknown>,
                                ) => {
                                    const next = [...slides];
                                    next[idx] = { ...slide, ...patch };
                                    updateRepeatableArray('slides', next);
                                };

                                return (
                                    <RepeatableItemCard
                                        key={slideId}
                                        index={idx}
                                        total={slides.length}
                                        title={
                                            readStringValue(slide.title) ??
                                            t(
                                                'admin.pageEditor.form.slideIndex',
                                                { index: idx + 1 },
                                            )
                                        }
                                        subtitle={readStringValue(
                                            slide.eyebrow,
                                        )}
                                        isActive={isActive}
                                        issueCount={countPrefixIssues(
                                            issues,
                                            `slides.${idx}`,
                                        )}
                                        canMoveUp={idx > 0}
                                        canMoveDown={idx < slides.length - 1}
                                        canDuplicate={
                                            slides.length < limits.max
                                        }
                                        canDelete={
                                            slides.length > limits.min &&
                                            !isLastActive
                                        }
                                        canToggleActive={!isLastActive}
                                        expanded={Boolean(expandedIds[slideId])}
                                        onToggleExpand={() =>
                                            toggleExpand(slideId)
                                        }
                                        onToggleActive={() =>
                                            updateSlide({
                                                is_active: !isActive,
                                            })
                                        }
                                        onMoveUp={() =>
                                            updateRepeatableArray(
                                                'slides',
                                                moveArrayItem(
                                                    slides,
                                                    idx,
                                                    idx - 1,
                                                ),
                                            )
                                        }
                                        onMoveDown={() =>
                                            updateRepeatableArray(
                                                'slides',
                                                moveArrayItem(
                                                    slides,
                                                    idx,
                                                    idx + 1,
                                                ),
                                            )
                                        }
                                        onDuplicate={() => {
                                            const copy =
                                                duplicateRepeatableItem(slide);
                                            const next = [...slides];
                                            next.splice(idx + 1, 0, copy);
                                            updateRepeatableArray(
                                                'slides',
                                                next,
                                            );
                                            expandItem(copy.id as string);
                                        }}
                                        onDelete={() =>
                                            updateRepeatableArray(
                                                'slides',
                                                slides.filter(
                                                    (_, i) => i !== idx,
                                                ),
                                            )
                                        }
                                        dataTestPrefix="hero-slide"
                                    >
                                        <TextFieldControl
                                            label={t(
                                                'admin.pageEditor.prop.eyebrow',
                                            )}
                                            value={
                                                typeof slide.eyebrow ===
                                                'string'
                                                    ? slide.eyebrow
                                                    : ''
                                            }
                                            maxLength={80}
                                            issue={findFieldIssue(
                                                issues,
                                                `slides.${idx}.eyebrow`,
                                            )}
                                            dataTest={`slide-${idx}-eyebrow`}
                                            onChange={(val) =>
                                                updateSlide({ eyebrow: val })
                                            }
                                        />

                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <TextFieldControl
                                                label={t(
                                                    'admin.pageEditor.prop.title',
                                                )}
                                                value={
                                                    typeof slide.title ===
                                                    'string'
                                                        ? slide.title
                                                        : ''
                                                }
                                                maxLength={120}
                                                issue={findFieldIssue(
                                                    issues,
                                                    `slides.${idx}.title`,
                                                )}
                                                dataTest={`slide-${idx}-title`}
                                                onChange={(val) =>
                                                    updateSlide({ title: val })
                                                }
                                            />
                                            <TextFieldControl
                                                label={t(
                                                    'admin.pageEditor.prop.titleHighlight',
                                                )}
                                                value={
                                                    typeof slide.title_highlight ===
                                                    'string'
                                                        ? slide.title_highlight
                                                        : ''
                                                }
                                                maxLength={80}
                                                optional
                                                issue={findFieldIssue(
                                                    issues,
                                                    `slides.${idx}.title_highlight`,
                                                )}
                                                dataTest={`slide-${idx}-title_highlight`}
                                                onChange={(val) =>
                                                    updateSlide({
                                                        title_highlight:
                                                            nullableInput(val),
                                                    })
                                                }
                                            />
                                        </div>

                                        <TextFieldControl
                                            label={t(
                                                'admin.pageEditor.prop.subtitle',
                                            )}
                                            value={
                                                typeof slide.subtitle ===
                                                'string'
                                                    ? slide.subtitle
                                                    : ''
                                            }
                                            maxLength={400}
                                            multiline
                                            rows={3}
                                            issue={findFieldIssue(
                                                issues,
                                                `slides.${idx}.subtitle`,
                                            )}
                                            dataTest={`slide-${idx}-subtitle`}
                                            onChange={(val) =>
                                                updateSlide({ subtitle: val })
                                            }
                                        />

                                        <MediaFieldControl
                                            label={t(
                                                'admin.pageEditor.field.mediaRef',
                                            )}
                                            mediaId={readNumberValue(
                                                slide.background_media_id,
                                            )}
                                            altText={
                                                typeof slide.background_alt ===
                                                'string'
                                                    ? slide.background_alt
                                                    : ''
                                            }
                                            altMaxLength={255}
                                            mediaReferences={mediaReferences}
                                            onMediaResolved={onMediaResolved}
                                            onChangeMedia={(id, alt) =>
                                                updateSlide({
                                                    background_media_id: id,
                                                    background_alt: alt ?? '',
                                                })
                                            }
                                            onChangeAlt={(alt) =>
                                                updateSlide({
                                                    background_alt: alt,
                                                })
                                            }
                                            mediaIssue={findFieldIssue(
                                                issues,
                                                `slides.${idx}.background_media_id`,
                                            )}
                                            altIssue={findFieldIssue(
                                                issues,
                                                `slides.${idx}.background_alt`,
                                            )}
                                            dataTestPrefix={`slide-${idx}-media`}
                                        />

                                        <CtaFieldGroup
                                            title={t(
                                                'admin.pageEditor.field.primaryCta',
                                            )}
                                            value={slide.primary_cta}
                                            labelIssue={findFieldIssue(
                                                issues,
                                                `slides.${idx}.primary_cta.label`,
                                            )}
                                            urlIssue={findFieldIssue(
                                                issues,
                                                `slides.${idx}.primary_cta.url`,
                                            )}
                                            dataTestPrefix={`slide-${idx}-primary-cta`}
                                            onChange={(cta) =>
                                                updateSlide({
                                                    primary_cta: cta,
                                                })
                                            }
                                        />

                                        <CtaFieldGroup
                                            title={t(
                                                'admin.pageEditor.field.secondaryCta',
                                            )}
                                            value={slide.secondary_cta}
                                            labelIssue={findFieldIssue(
                                                issues,
                                                `slides.${idx}.secondary_cta.label`,
                                            )}
                                            urlIssue={findFieldIssue(
                                                issues,
                                                `slides.${idx}.secondary_cta.url`,
                                            )}
                                            dataTestPrefix={`slide-${idx}-secondary-cta`}
                                            onChange={(cta) =>
                                                updateSlide({
                                                    secondary_cta: cta,
                                                })
                                            }
                                        />
                                    </RepeatableItemCard>
                                );
                            })}
                        </div>
                    </div>
                );
            }

            case 'services':
            case 'work_process': {
                const isServices = section.type === 'services';
                const items = readArrayValue(data.items).filter(isPlainRecord);
                const limits = REPEATABLE_ARRAY_LIMITS[`${section.type}.items`];
                const itemsIssue = findFieldIssue(issues, 'items');

                return (
                    <div className="space-y-5">
                        {renderSectionHeaderFields()}

                        {renderRepeatableListHeader(
                            t('admin.pageEditor.field.repeatableItems', {
                                count: items.length,
                            }),
                            items.length,
                            limits.max,
                            t('admin.pageEditor.action.addItem'),
                            () => {
                                const nextItem = isServices
                                    ? createDefaultServiceItem()
                                    : createDefaultWorkProcessItem();
                                updateRepeatableArray('items', [
                                    ...items,
                                    nextItem,
                                ]);
                                expandItem(nextItem.id as string);
                            },
                            `add-${section.type}-item`,
                        )}

                        {itemsIssue ? (
                            <p className="text-xs font-medium text-destructive">
                                {formatValidationIssue(itemsIssue, t)}
                            </p>
                        ) : null}

                        <div className="space-y-3">
                            {items.map((item, idx) => {
                                const itemId =
                                    readStringValue(item.id) ?? `item-${idx}`;
                                const isActive =
                                    readBooleanValue(item.is_active) ?? true;
                                const iconVal =
                                    readStringValue(item.icon) ??
                                    (isServices ? 'code' : 'search');
                                const updateItem = (
                                    patch: Record<string, unknown>,
                                ) => {
                                    const next = [...items];
                                    next[idx] = { ...item, ...patch };
                                    updateRepeatableArray('items', next);
                                };

                                return (
                                    <RepeatableItemCard
                                        key={itemId}
                                        index={idx}
                                        total={items.length}
                                        title={
                                            readStringValue(item.title) ??
                                            t(
                                                'admin.pageEditor.form.itemIndex',
                                                { index: idx + 1 },
                                            )
                                        }
                                        subtitle={iconVal}
                                        isActive={isActive}
                                        issueCount={countPrefixIssues(
                                            issues,
                                            `items.${idx}`,
                                        )}
                                        canMoveUp={idx > 0}
                                        canMoveDown={idx < items.length - 1}
                                        canDuplicate={items.length < limits.max}
                                        canDelete={items.length > limits.min}
                                        expanded={Boolean(expandedIds[itemId])}
                                        onToggleExpand={() =>
                                            toggleExpand(itemId)
                                        }
                                        onToggleActive={() =>
                                            updateItem({ is_active: !isActive })
                                        }
                                        onMoveUp={() =>
                                            updateRepeatableArray(
                                                'items',
                                                moveArrayItem(
                                                    items,
                                                    idx,
                                                    idx - 1,
                                                ),
                                            )
                                        }
                                        onMoveDown={() =>
                                            updateRepeatableArray(
                                                'items',
                                                moveArrayItem(
                                                    items,
                                                    idx,
                                                    idx + 1,
                                                ),
                                            )
                                        }
                                        onDuplicate={() => {
                                            const copy =
                                                duplicateRepeatableItem(item);
                                            const next = [...items];
                                            next.splice(idx + 1, 0, copy);
                                            updateRepeatableArray(
                                                'items',
                                                next,
                                            );
                                            expandItem(copy.id as string);
                                        }}
                                        onDelete={() =>
                                            updateRepeatableArray(
                                                'items',
                                                items.filter(
                                                    (_, i) => i !== idx,
                                                ),
                                            )
                                        }
                                        dataTestPrefix={`${section.type}-item`}
                                    >
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <FieldWrapper
                                                label={t(
                                                    'admin.pageEditor.prop.icon',
                                                )}
                                            >
                                                <Select
                                                    value={iconVal}
                                                    onValueChange={(val) =>
                                                        updateItem({
                                                            icon: val,
                                                        })
                                                    }
                                                >
                                                    <SelectTrigger
                                                        className="w-full rounded-xl"
                                                        data-test={`${section.type}-item-${idx}-icon`}
                                                    >
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {(isServices
                                                            ? SERVICE_ICON_OPTIONS
                                                            : WORK_PROCESS_ICON_OPTIONS
                                                        ).map((iconOption) => (
                                                            <SelectItem
                                                                key={iconOption}
                                                                value={
                                                                    iconOption
                                                                }
                                                            >
                                                                <span className="inline-flex items-center gap-2">
                                                                    {isServices ? (
                                                                        <ServiceIcon
                                                                            icon={
                                                                                iconOption as ServiceIconKey
                                                                            }
                                                                            size={
                                                                                14
                                                                            }
                                                                        />
                                                                    ) : (
                                                                        <WorkProcessIcon
                                                                            icon={
                                                                                iconOption as WorkProcessIconKey
                                                                            }
                                                                            size={
                                                                                14
                                                                            }
                                                                        />
                                                                    )}
                                                                    <span>
                                                                        {
                                                                            iconOption
                                                                        }
                                                                    </span>
                                                                </span>
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </FieldWrapper>

                                            <TextFieldControl
                                                label={t(
                                                    'admin.pageEditor.prop.title',
                                                )}
                                                value={
                                                    typeof item.title ===
                                                    'string'
                                                        ? item.title
                                                        : ''
                                                }
                                                maxLength={100}
                                                issue={findFieldIssue(
                                                    issues,
                                                    `items.${idx}.title`,
                                                )}
                                                dataTest={`${section.type}-item-${idx}-title`}
                                                onChange={(val) =>
                                                    updateItem({ title: val })
                                                }
                                            />
                                        </div>

                                        <TextFieldControl
                                            label={t(
                                                'admin.pageEditor.prop.description',
                                            )}
                                            value={
                                                typeof item.description ===
                                                'string'
                                                    ? item.description
                                                    : ''
                                            }
                                            maxLength={400}
                                            multiline
                                            rows={3}
                                            issue={findFieldIssue(
                                                issues,
                                                `items.${idx}.description`,
                                            )}
                                            dataTest={`${section.type}-item-${idx}-description`}
                                            onChange={(val) =>
                                                updateItem({ description: val })
                                            }
                                        />
                                    </RepeatableItemCard>
                                );
                            })}
                        </div>
                    </div>
                );
            }

            case 'tech_stack': {
                const items = readArrayValue(data.items).filter(isPlainRecord);
                const limits = REPEATABLE_ARRAY_LIMITS['tech_stack.items'];
                const itemsIssue = findFieldIssue(issues, 'items');

                return (
                    <div className="space-y-5">
                        {renderSectionHeaderFields()}

                        {renderRepeatableListHeader(
                            t('admin.pageEditor.field.repeatableItems', {
                                count: items.length,
                            }),
                            items.length,
                            limits.max,
                            t('admin.pageEditor.action.addItem'),
                            () => {
                                const nextItem = createDefaultTechStackItem();
                                updateRepeatableArray('items', [
                                    ...items,
                                    nextItem,
                                ]);
                                expandItem(nextItem.id as string);
                            },
                            'add-tech_stack-item',
                        )}

                        {itemsIssue ? (
                            <p className="text-xs font-medium text-destructive">
                                {formatValidationIssue(itemsIssue, t)}
                            </p>
                        ) : null}

                        <div className="space-y-3">
                            {items.map((item, idx) => {
                                const itemId =
                                    readStringValue(item.id) ?? `tech-${idx}`;
                                const isActive =
                                    readBooleanValue(item.is_active) ?? true;
                                const updateItem = (
                                    patch: Record<string, unknown>,
                                ) => {
                                    const next = [...items];
                                    next[idx] = { ...item, ...patch };
                                    updateRepeatableArray('items', next);
                                };

                                return (
                                    <RepeatableItemCard
                                        key={itemId}
                                        index={idx}
                                        total={items.length}
                                        title={
                                            readStringValue(item.name) ??
                                            t(
                                                'admin.pageEditor.form.itemIndex',
                                                { index: idx + 1 },
                                            )
                                        }
                                        isActive={isActive}
                                        issueCount={countPrefixIssues(
                                            issues,
                                            `items.${idx}`,
                                        )}
                                        canMoveUp={idx > 0}
                                        canMoveDown={idx < items.length - 1}
                                        canDuplicate={items.length < limits.max}
                                        canDelete={items.length > limits.min}
                                        expanded={Boolean(expandedIds[itemId])}
                                        onToggleExpand={() =>
                                            toggleExpand(itemId)
                                        }
                                        onToggleActive={() =>
                                            updateItem({ is_active: !isActive })
                                        }
                                        onMoveUp={() =>
                                            updateRepeatableArray(
                                                'items',
                                                moveArrayItem(
                                                    items,
                                                    idx,
                                                    idx - 1,
                                                ),
                                            )
                                        }
                                        onMoveDown={() =>
                                            updateRepeatableArray(
                                                'items',
                                                moveArrayItem(
                                                    items,
                                                    idx,
                                                    idx + 1,
                                                ),
                                            )
                                        }
                                        onDuplicate={() => {
                                            const copy =
                                                duplicateRepeatableItem(item);
                                            const next = [...items];
                                            next.splice(idx + 1, 0, copy);
                                            updateRepeatableArray(
                                                'items',
                                                next,
                                            );
                                            expandItem(copy.id as string);
                                        }}
                                        onDelete={() =>
                                            updateRepeatableArray(
                                                'items',
                                                items.filter(
                                                    (_, i) => i !== idx,
                                                ),
                                            )
                                        }
                                        dataTestPrefix="tech_stack-item"
                                    >
                                        <TextFieldControl
                                            label={t(
                                                'admin.pageEditor.prop.name',
                                            )}
                                            value={
                                                typeof item.name === 'string'
                                                    ? item.name
                                                    : ''
                                            }
                                            maxLength={60}
                                            issue={findFieldIssue(
                                                issues,
                                                `items.${idx}.name`,
                                            )}
                                            dataTest={`tech_stack-item-${idx}-name`}
                                            onChange={(val) =>
                                                updateItem({ name: val })
                                            }
                                        />

                                        <MediaFieldControl
                                            label={t(
                                                'admin.pageEditor.field.mediaRef',
                                            )}
                                            mediaId={readNumberValue(
                                                item.icon_media_id,
                                            )}
                                            altText={
                                                typeof item.icon_alt ===
                                                'string'
                                                    ? item.icon_alt
                                                    : ''
                                            }
                                            altMaxLength={120}
                                            mediaReferences={mediaReferences}
                                            onMediaResolved={onMediaResolved}
                                            onChangeMedia={(id, alt) =>
                                                updateItem({
                                                    icon_media_id: id,
                                                    icon_alt: alt ?? '',
                                                })
                                            }
                                            onChangeAlt={(alt) =>
                                                updateItem({ icon_alt: alt })
                                            }
                                            mediaIssue={findFieldIssue(
                                                issues,
                                                `items.${idx}.icon_media_id`,
                                            )}
                                            altIssue={findFieldIssue(
                                                issues,
                                                `items.${idx}.icon_alt`,
                                            )}
                                            dataTestPrefix={`tech_stack-item-${idx}-media`}
                                        />
                                    </RepeatableItemCard>
                                );
                            })}
                        </div>
                    </div>
                );
            }

            case 'portfolio_products': {
                const items = readArrayValue(data.items).filter(isPlainRecord);
                const limits =
                    REPEATABLE_ARRAY_LIMITS['portfolio_products.items'];
                const itemsIssue = findFieldIssue(issues, 'items');

                return (
                    <div className="space-y-5">
                        {renderSectionHeaderFields()}

                        <TextFieldControl
                            label={t('admin.pageEditor.prop.subheading')}
                            value={
                                typeof data.subheading === 'string'
                                    ? data.subheading
                                    : ''
                            }
                            maxLength={80}
                            optional
                            issue={findFieldIssue(issues, 'subheading')}
                            dataTest="field-subheading"
                            onChange={(val) =>
                                updateData({ subheading: nullableInput(val) })
                            }
                        />

                        {renderRepeatableListHeader(
                            t('admin.pageEditor.field.repeatableItems', {
                                count: items.length,
                            }),
                            items.length,
                            limits.max,
                            t('admin.pageEditor.action.addItem'),
                            () => {
                                const nextItem = createDefaultPortfolioItem();
                                updateRepeatableArray('items', [
                                    ...items,
                                    nextItem,
                                ]);
                                expandItem(nextItem.id as string);
                            },
                            'add-portfolio_products-item',
                        )}

                        {itemsIssue ? (
                            <p className="text-xs font-medium text-destructive">
                                {formatValidationIssue(itemsIssue, t)}
                            </p>
                        ) : null}

                        <div className="space-y-3">
                            {items.map((item, idx) => {
                                const itemId =
                                    readStringValue(item.id) ??
                                    `portfolio-${idx}`;
                                const isActive =
                                    readBooleanValue(item.is_active) ?? true;
                                const updateItem = (
                                    patch: Record<string, unknown>,
                                ) => {
                                    const next = [...items];
                                    next[idx] = { ...item, ...patch };
                                    updateRepeatableArray('items', next);
                                };

                                return (
                                    <RepeatableItemCard
                                        key={itemId}
                                        index={idx}
                                        total={items.length}
                                        title={
                                            readStringValue(item.title) ??
                                            t(
                                                'admin.pageEditor.form.itemIndex',
                                                { index: idx + 1 },
                                            )
                                        }
                                        subtitle={readStringValue(
                                            item.category,
                                        )}
                                        isActive={isActive}
                                        issueCount={countPrefixIssues(
                                            issues,
                                            `items.${idx}`,
                                        )}
                                        canMoveUp={idx > 0}
                                        canMoveDown={idx < items.length - 1}
                                        canDuplicate={items.length < limits.max}
                                        canDelete={items.length > limits.min}
                                        expanded={Boolean(expandedIds[itemId])}
                                        onToggleExpand={() =>
                                            toggleExpand(itemId)
                                        }
                                        onToggleActive={() =>
                                            updateItem({ is_active: !isActive })
                                        }
                                        onMoveUp={() =>
                                            updateRepeatableArray(
                                                'items',
                                                moveArrayItem(
                                                    items,
                                                    idx,
                                                    idx - 1,
                                                ),
                                            )
                                        }
                                        onMoveDown={() =>
                                            updateRepeatableArray(
                                                'items',
                                                moveArrayItem(
                                                    items,
                                                    idx,
                                                    idx + 1,
                                                ),
                                            )
                                        }
                                        onDuplicate={() => {
                                            const copy =
                                                duplicateRepeatableItem(item);
                                            const next = [...items];
                                            next.splice(idx + 1, 0, copy);
                                            updateRepeatableArray(
                                                'items',
                                                next,
                                            );
                                            expandItem(copy.id as string);
                                        }}
                                        onDelete={() =>
                                            updateRepeatableArray(
                                                'items',
                                                items.filter(
                                                    (_, i) => i !== idx,
                                                ),
                                            )
                                        }
                                        dataTestPrefix="portfolio_products-item"
                                    >
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <TextFieldControl
                                                label={t(
                                                    'admin.pageEditor.prop.category',
                                                )}
                                                value={
                                                    typeof item.category ===
                                                    'string'
                                                        ? item.category
                                                        : ''
                                                }
                                                maxLength={80}
                                                issue={findFieldIssue(
                                                    issues,
                                                    `items.${idx}.category`,
                                                )}
                                                dataTest={`portfolio_products-item-${idx}-category`}
                                                onChange={(val) =>
                                                    updateItem({
                                                        category: val,
                                                    })
                                                }
                                            />
                                            <TextFieldControl
                                                label={t(
                                                    'admin.pageEditor.prop.title',
                                                )}
                                                value={
                                                    typeof item.title ===
                                                    'string'
                                                        ? item.title
                                                        : ''
                                                }
                                                maxLength={100}
                                                issue={findFieldIssue(
                                                    issues,
                                                    `items.${idx}.title`,
                                                )}
                                                dataTest={`portfolio_products-item-${idx}-title`}
                                                onChange={(val) =>
                                                    updateItem({ title: val })
                                                }
                                            />
                                        </div>

                                        <TextFieldControl
                                            label={t(
                                                'admin.pageEditor.prop.description',
                                            )}
                                            value={
                                                typeof item.description ===
                                                'string'
                                                    ? item.description
                                                    : ''
                                            }
                                            maxLength={400}
                                            multiline
                                            rows={3}
                                            issue={findFieldIssue(
                                                issues,
                                                `items.${idx}.description`,
                                            )}
                                            dataTest={`portfolio_products-item-${idx}-description`}
                                            onChange={(val) =>
                                                updateItem({ description: val })
                                            }
                                        />

                                        <TextFieldControl
                                            label={t(
                                                'admin.pageEditor.prop.url',
                                            )}
                                            value={
                                                typeof item.url === 'string'
                                                    ? item.url
                                                    : ''
                                            }
                                            maxLength={255}
                                            optional
                                            placeholder="https://..."
                                            hint={t(
                                                'admin.pageEditor.form.safeUrlHint',
                                            )}
                                            issue={findFieldIssue(
                                                issues,
                                                `items.${idx}.url`,
                                            )}
                                            dataTest={`portfolio_products-item-${idx}-url`}
                                            onChange={(val) =>
                                                updateItem({
                                                    url: nullableInput(val),
                                                })
                                            }
                                        />

                                        <MediaFieldControl
                                            label={t(
                                                'admin.pageEditor.field.mediaRef',
                                            )}
                                            mediaId={readNumberValue(
                                                item.thumbnail_media_id,
                                            )}
                                            altText={
                                                typeof item.thumbnail_alt ===
                                                'string'
                                                    ? item.thumbnail_alt
                                                    : ''
                                            }
                                            altMaxLength={255}
                                            nullable
                                            mediaReferences={mediaReferences}
                                            onMediaResolved={onMediaResolved}
                                            onChangeMedia={(id, alt) =>
                                                updateItem({
                                                    thumbnail_media_id: id,
                                                    thumbnail_alt:
                                                        id === null
                                                            ? null
                                                            : (alt ?? ''),
                                                })
                                            }
                                            onChangeAlt={(alt) =>
                                                updateItem({
                                                    thumbnail_alt:
                                                        nullableInput(alt),
                                                })
                                            }
                                            altIssue={findFieldIssue(
                                                issues,
                                                `items.${idx}.thumbnail_alt`,
                                            )}
                                            dataTestPrefix={`portfolio_products-item-${idx}-media`}
                                        />
                                    </RepeatableItemCard>
                                );
                            })}
                        </div>
                    </div>
                );
            }

            case 'clients': {
                const items = readArrayValue(data.items).filter(isPlainRecord);
                const limits = REPEATABLE_ARRAY_LIMITS['clients.items'];
                const itemsIssue = findFieldIssue(issues, 'items');

                return (
                    <div className="space-y-5">
                        {renderSectionHeaderFields()}

                        {section.is_visible && items.length === 0 ? (
                            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200">
                                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                                <p>
                                    {t(
                                        'admin.pageEditor.form.clientsEmptyVisibleHint',
                                    )}
                                </p>
                            </div>
                        ) : null}

                        {renderRepeatableListHeader(
                            t('admin.pageEditor.field.repeatableItems', {
                                count: items.length,
                            }),
                            items.length,
                            limits.max,
                            t('admin.pageEditor.action.addItem'),
                            () => {
                                const nextItem = createDefaultClientItem();
                                updateRepeatableArray('items', [
                                    ...items,
                                    nextItem,
                                ]);
                                expandItem(nextItem.id as string);
                            },
                            'add-clients-item',
                        )}

                        {itemsIssue ? (
                            <p className="text-xs font-medium text-destructive">
                                {formatValidationIssue(itemsIssue, t)}
                            </p>
                        ) : null}

                        {items.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                                {t('admin.pageEditor.field.emptyItems')}
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {items.map((item, idx) => {
                                    const itemId =
                                        readStringValue(item.id) ??
                                        `client-${idx}`;
                                    const isActive =
                                        readBooleanValue(item.is_active) ??
                                        true;
                                    const updateItem = (
                                        patch: Record<string, unknown>,
                                    ) => {
                                        const next = [...items];
                                        next[idx] = { ...item, ...patch };
                                        updateRepeatableArray('items', next);
                                    };

                                    return (
                                        <RepeatableItemCard
                                            key={itemId}
                                            index={idx}
                                            total={items.length}
                                            title={
                                                readStringValue(item.name) ??
                                                t(
                                                    'admin.pageEditor.form.itemIndex',
                                                    { index: idx + 1 },
                                                )
                                            }
                                            subtitle={readStringValue(item.url)}
                                            isActive={isActive}
                                            issueCount={countPrefixIssues(
                                                issues,
                                                `items.${idx}`,
                                            )}
                                            canMoveUp={idx > 0}
                                            canMoveDown={idx < items.length - 1}
                                            canDuplicate={
                                                items.length < limits.max
                                            }
                                            canDelete
                                            expanded={Boolean(
                                                expandedIds[itemId],
                                            )}
                                            onToggleExpand={() =>
                                                toggleExpand(itemId)
                                            }
                                            onToggleActive={() =>
                                                updateItem({
                                                    is_active: !isActive,
                                                })
                                            }
                                            onMoveUp={() =>
                                                updateRepeatableArray(
                                                    'items',
                                                    moveArrayItem(
                                                        items,
                                                        idx,
                                                        idx - 1,
                                                    ),
                                                )
                                            }
                                            onMoveDown={() =>
                                                updateRepeatableArray(
                                                    'items',
                                                    moveArrayItem(
                                                        items,
                                                        idx,
                                                        idx + 1,
                                                    ),
                                                )
                                            }
                                            onDuplicate={() => {
                                                const copy =
                                                    duplicateRepeatableItem(
                                                        item,
                                                    );
                                                const next = [...items];
                                                next.splice(idx + 1, 0, copy);
                                                updateRepeatableArray(
                                                    'items',
                                                    next,
                                                );
                                                expandItem(copy.id as string);
                                            }}
                                            onDelete={() =>
                                                updateRepeatableArray(
                                                    'items',
                                                    items.filter(
                                                        (_, i) => i !== idx,
                                                    ),
                                                )
                                            }
                                            dataTestPrefix="clients-item"
                                        >
                                            <div className="grid gap-3 sm:grid-cols-2">
                                                <TextFieldControl
                                                    label={t(
                                                        'admin.pageEditor.prop.name',
                                                    )}
                                                    value={
                                                        typeof item.name ===
                                                        'string'
                                                            ? item.name
                                                            : ''
                                                    }
                                                    maxLength={80}
                                                    issue={findFieldIssue(
                                                        issues,
                                                        `items.${idx}.name`,
                                                    )}
                                                    dataTest={`clients-item-${idx}-name`}
                                                    onChange={(val) =>
                                                        updateItem({
                                                            name: val,
                                                        })
                                                    }
                                                />
                                                <TextFieldControl
                                                    label={t(
                                                        'admin.pageEditor.prop.url',
                                                    )}
                                                    value={
                                                        typeof item.url ===
                                                        'string'
                                                            ? item.url
                                                            : ''
                                                    }
                                                    maxLength={255}
                                                    optional
                                                    placeholder="https://..."
                                                    issue={findFieldIssue(
                                                        issues,
                                                        `items.${idx}.url`,
                                                    )}
                                                    dataTest={`clients-item-${idx}-url`}
                                                    onChange={(val) =>
                                                        updateItem({
                                                            url: nullableInput(
                                                                val,
                                                            ),
                                                        })
                                                    }
                                                />
                                            </div>

                                            <MediaFieldControl
                                                label={t(
                                                    'admin.pageEditor.field.mediaRef',
                                                )}
                                                mediaId={readNumberValue(
                                                    item.logo_media_id,
                                                )}
                                                altText={
                                                    typeof item.logo_alt ===
                                                    'string'
                                                        ? item.logo_alt
                                                        : ''
                                                }
                                                altMaxLength={120}
                                                mediaReferences={
                                                    mediaReferences
                                                }
                                                onMediaResolved={
                                                    onMediaResolved
                                                }
                                                onChangeMedia={(id, alt) =>
                                                    updateItem({
                                                        logo_media_id: id,
                                                        logo_alt: alt ?? '',
                                                    })
                                                }
                                                onChangeAlt={(alt) =>
                                                    updateItem({
                                                        logo_alt: alt,
                                                    })
                                                }
                                                mediaIssue={findFieldIssue(
                                                    issues,
                                                    `items.${idx}.logo_media_id`,
                                                )}
                                                altIssue={findFieldIssue(
                                                    issues,
                                                    `items.${idx}.logo_alt`,
                                                )}
                                                dataTestPrefix={`clients-item-${idx}-media`}
                                            />
                                        </RepeatableItemCard>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                );
            }

            case 'advantages': {
                const items = readArrayValue(data.items).filter(isPlainRecord);
                const limits = REPEATABLE_ARRAY_LIMITS['advantages.items'];
                const itemsIssue = findFieldIssue(issues, 'items');

                return (
                    <div className="space-y-5">
                        {renderSectionHeaderFields()}

                        {renderRepeatableListHeader(
                            t('admin.pageEditor.field.repeatableItems', {
                                count: items.length,
                            }),
                            items.length,
                            limits.max,
                            t('admin.pageEditor.action.addItem'),
                            () => {
                                const nextItem = createDefaultAdvantageItem();
                                updateRepeatableArray('items', [
                                    ...items,
                                    nextItem,
                                ]);
                                expandItem(nextItem.id as string);
                            },
                            'add-advantages-item',
                        )}

                        {itemsIssue ? (
                            <p className="text-xs font-medium text-destructive">
                                {formatValidationIssue(itemsIssue, t)}
                            </p>
                        ) : null}

                        <div className="space-y-3">
                            {items.map((item, idx) => {
                                const itemId =
                                    readStringValue(item.id) ?? `adv-${idx}`;
                                const isActive =
                                    readBooleanValue(item.is_active) ?? true;
                                const updateItem = (
                                    patch: Record<string, unknown>,
                                ) => {
                                    const next = [...items];
                                    next[idx] = { ...item, ...patch };
                                    updateRepeatableArray('items', next);
                                };

                                return (
                                    <RepeatableItemCard
                                        key={itemId}
                                        index={idx}
                                        total={items.length}
                                        title={
                                            readStringValue(item.title) ??
                                            t(
                                                'admin.pageEditor.form.itemIndex',
                                                { index: idx + 1 },
                                            )
                                        }
                                        isActive={isActive}
                                        issueCount={countPrefixIssues(
                                            issues,
                                            `items.${idx}`,
                                        )}
                                        canMoveUp={idx > 0}
                                        canMoveDown={idx < items.length - 1}
                                        canDuplicate={items.length < limits.max}
                                        canDelete={items.length > limits.min}
                                        expanded={Boolean(expandedIds[itemId])}
                                        onToggleExpand={() =>
                                            toggleExpand(itemId)
                                        }
                                        onToggleActive={() =>
                                            updateItem({ is_active: !isActive })
                                        }
                                        onMoveUp={() =>
                                            updateRepeatableArray(
                                                'items',
                                                moveArrayItem(
                                                    items,
                                                    idx,
                                                    idx - 1,
                                                ),
                                            )
                                        }
                                        onMoveDown={() =>
                                            updateRepeatableArray(
                                                'items',
                                                moveArrayItem(
                                                    items,
                                                    idx,
                                                    idx + 1,
                                                ),
                                            )
                                        }
                                        onDuplicate={() => {
                                            const copy =
                                                duplicateRepeatableItem(item);
                                            const next = [...items];
                                            next.splice(idx + 1, 0, copy);
                                            updateRepeatableArray(
                                                'items',
                                                next,
                                            );
                                            expandItem(copy.id as string);
                                        }}
                                        onDelete={() =>
                                            updateRepeatableArray(
                                                'items',
                                                items.filter(
                                                    (_, i) => i !== idx,
                                                ),
                                            )
                                        }
                                        dataTestPrefix="advantages-item"
                                    >
                                        <TextFieldControl
                                            label={t(
                                                'admin.pageEditor.prop.title',
                                            )}
                                            value={
                                                typeof item.title === 'string'
                                                    ? item.title
                                                    : ''
                                            }
                                            maxLength={100}
                                            issue={findFieldIssue(
                                                issues,
                                                `items.${idx}.title`,
                                            )}
                                            dataTest={`advantages-item-${idx}-title`}
                                            onChange={(val) =>
                                                updateItem({ title: val })
                                            }
                                        />
                                        <TextFieldControl
                                            label={t(
                                                'admin.pageEditor.prop.description',
                                            )}
                                            value={
                                                typeof item.description ===
                                                'string'
                                                    ? item.description
                                                    : ''
                                            }
                                            maxLength={400}
                                            multiline
                                            rows={3}
                                            issue={findFieldIssue(
                                                issues,
                                                `items.${idx}.description`,
                                            )}
                                            dataTest={`advantages-item-${idx}-description`}
                                            onChange={(val) =>
                                                updateItem({ description: val })
                                            }
                                        />
                                    </RepeatableItemCard>
                                );
                            })}
                        </div>
                    </div>
                );
            }

            case 'cta': {
                return (
                    <div className="space-y-4">
                        <TextFieldControl
                            label={t('admin.pageEditor.prop.heading')}
                            value={
                                typeof data.heading === 'string'
                                    ? data.heading
                                    : ''
                            }
                            maxLength={120}
                            issue={findFieldIssue(issues, 'heading')}
                            dataTest="field-heading"
                            onChange={(val) => updateData({ heading: val })}
                        />
                        <TextFieldControl
                            label={t('admin.pageEditor.prop.description')}
                            value={
                                typeof data.description === 'string'
                                    ? data.description
                                    : ''
                            }
                            maxLength={400}
                            optional
                            multiline
                            rows={3}
                            issue={findFieldIssue(issues, 'description')}
                            dataTest="field-description"
                            onChange={(val) =>
                                updateData({ description: nullableInput(val) })
                            }
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <TextFieldControl
                                label={t('admin.pageEditor.prop.buttonLabel')}
                                value={
                                    typeof data.button_label === 'string'
                                        ? data.button_label
                                        : ''
                                }
                                maxLength={40}
                                issue={findFieldIssue(issues, 'button_label')}
                                dataTest="field-button_label"
                                onChange={(val) =>
                                    updateData({ button_label: val })
                                }
                            />
                            <TextFieldControl
                                label={t('admin.pageEditor.prop.buttonUrl')}
                                value={
                                    typeof data.button_url === 'string'
                                        ? data.button_url
                                        : ''
                                }
                                maxLength={255}
                                placeholder="/contact"
                                hint={t('admin.pageEditor.form.safeUrlHint')}
                                issue={findFieldIssue(issues, 'button_url')}
                                dataTest="field-button_url"
                                onChange={(val) =>
                                    updateData({ button_url: val })
                                }
                            />
                        </div>
                    </div>
                );
            }

            case 'about_hero': {
                return (
                    <div className="space-y-4">
                        <TextFieldControl
                            label={t('admin.pageEditor.prop.title')}
                            value={
                                typeof data.title === 'string' ? data.title : ''
                            }
                            maxLength={100}
                            multiline
                            rows={2}
                            hint={t('admin.pageEditor.form.aboutHeroTitleHint')}
                            issue={findFieldIssue(issues, 'title')}
                            dataTest="field-title"
                            onChange={(val) => updateData({ title: val })}
                        />
                        <TextFieldControl
                            label={t('admin.pageEditor.prop.subtitle')}
                            value={
                                typeof data.subtitle === 'string'
                                    ? data.subtitle
                                    : ''
                            }
                            maxLength={300}
                            multiline
                            rows={2}
                            issue={findFieldIssue(issues, 'subtitle')}
                            dataTest="field-subtitle"
                            onChange={(val) => updateData({ subtitle: val })}
                        />
                        <MediaFieldControl
                            label={t('admin.pageEditor.field.mediaRef')}
                            mediaId={readNumberValue(data.background_media_id)}
                            altText={
                                typeof data.background_alt === 'string'
                                    ? data.background_alt
                                    : ''
                            }
                            altMaxLength={255}
                            mediaReferences={mediaReferences}
                            onMediaResolved={onMediaResolved}
                            onChangeMedia={(id, alt) =>
                                updateData({
                                    background_media_id: id,
                                    background_alt: alt ?? '',
                                })
                            }
                            onChangeAlt={(alt) =>
                                updateData({ background_alt: alt })
                            }
                            mediaIssue={findFieldIssue(
                                issues,
                                'background_media_id',
                            )}
                            altIssue={findFieldIssue(issues, 'background_alt')}
                            dataTestPrefix="about_hero-media"
                        />
                    </div>
                );
            }

            case 'studio_intro': {
                return (
                    <div className="space-y-4">
                        {renderSectionHeaderFields({
                            titleField: 'section_title',
                            highlightField: 'section_title_highlight',
                            descField: 'section_description',
                            titleMax: 100,
                            highlightMax: 60,
                            descMax: 300,
                        })}

                        <div className="grid gap-4 sm:grid-cols-2">
                            <TextFieldControl
                                label={t('admin.pageEditor.prop.introHeading')}
                                value={
                                    typeof data.intro_heading === 'string'
                                        ? data.intro_heading
                                        : ''
                                }
                                maxLength={80}
                                issue={findFieldIssue(issues, 'intro_heading')}
                                dataTest="field-intro_heading"
                                onChange={(val) =>
                                    updateData({ intro_heading: val })
                                }
                            />
                            <TextFieldControl
                                label={t(
                                    'admin.pageEditor.prop.introHighlight',
                                )}
                                value={
                                    typeof data.intro_highlight === 'string'
                                        ? data.intro_highlight
                                        : ''
                                }
                                maxLength={60}
                                optional
                                issue={findFieldIssue(
                                    issues,
                                    'intro_highlight',
                                )}
                                dataTest="field-intro_highlight"
                                onChange={(val) =>
                                    updateData({
                                        intro_highlight: nullableInput(val),
                                    })
                                }
                            />
                        </div>

                        <RestrictedRichTextField
                            label={t('admin.pageEditor.prop.bodyHtml')}
                            value={
                                typeof data.body_html === 'string'
                                    ? data.body_html
                                    : ''
                            }
                            mode="block"
                            maxLength={5000}
                            issue={findFieldIssue(issues, 'body_html')}
                            dataTest="field-body_html"
                            onChange={(val) => updateData({ body_html: val })}
                        />

                        <MediaFieldControl
                            label={t('admin.pageEditor.field.mediaRef')}
                            mediaId={readNumberValue(data.image_media_id)}
                            altText={
                                typeof data.image_alt === 'string'
                                    ? data.image_alt
                                    : ''
                            }
                            altMaxLength={255}
                            mediaReferences={mediaReferences}
                            onMediaResolved={onMediaResolved}
                            onChangeMedia={(id, alt) =>
                                updateData({
                                    image_media_id: id,
                                    image_alt: alt ?? '',
                                })
                            }
                            onChangeAlt={(alt) =>
                                updateData({ image_alt: alt })
                            }
                            mediaIssue={findFieldIssue(
                                issues,
                                'image_media_id',
                            )}
                            altIssue={findFieldIssue(issues, 'image_alt')}
                            dataTestPrefix="studio_intro-media"
                        />
                    </div>
                );
            }

            case 'vision_mission': {
                const missionItems = readArrayValue(data.mission_items).filter(
                    isPlainRecord,
                );
                const limits =
                    REPEATABLE_ARRAY_LIMITS['vision_mission.mission_items'];
                const missionIssue = findFieldIssue(issues, 'mission_items');
                const visionIcon = readStringValue(data.vision_icon) ?? 'eye';
                const missionIcon =
                    readStringValue(data.mission_icon) ?? 'bullseye';

                return (
                    <div className="space-y-5">
                        {renderSectionHeaderFields()}

                        <div className="space-y-3 rounded-2xl border border-border/75 bg-muted/20 p-4">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <TextFieldControl
                                    label={t(
                                        'admin.pageEditor.prop.visionTitle',
                                    )}
                                    value={
                                        typeof data.vision_title === 'string'
                                            ? data.vision_title
                                            : ''
                                    }
                                    maxLength={60}
                                    issue={findFieldIssue(
                                        issues,
                                        'vision_title',
                                    )}
                                    dataTest="field-vision_title"
                                    onChange={(val) =>
                                        updateData({ vision_title: val })
                                    }
                                />

                                <FieldWrapper
                                    label={t(
                                        'admin.pageEditor.prop.visionIcon',
                                    )}
                                >
                                    <Select
                                        value={visionIcon}
                                        onValueChange={(val) =>
                                            updateData({ vision_icon: val })
                                        }
                                    >
                                        <SelectTrigger
                                            className="w-full rounded-xl"
                                            data-test="field-vision_icon"
                                        >
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {VISION_ICON_OPTIONS.map((opt) => (
                                                <SelectItem
                                                    key={opt}
                                                    value={opt}
                                                >
                                                    <span className="inline-flex items-center gap-2">
                                                        <VisionIcon
                                                            icon={
                                                                opt as VisionIconKey
                                                            }
                                                            size={14}
                                                        />
                                                        <span>{opt}</span>
                                                    </span>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </FieldWrapper>
                            </div>

                            <TextFieldControl
                                label={t('admin.pageEditor.prop.visionText')}
                                value={
                                    typeof data.vision_text === 'string'
                                        ? data.vision_text
                                        : ''
                                }
                                maxLength={1000}
                                multiline
                                rows={3}
                                issue={findFieldIssue(issues, 'vision_text')}
                                dataTest="field-vision_text"
                                onChange={(val) =>
                                    updateData({ vision_text: val })
                                }
                            />
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <TextFieldControl
                                label={t('admin.pageEditor.prop.missionTitle')}
                                value={
                                    typeof data.mission_title === 'string'
                                        ? data.mission_title
                                        : ''
                                }
                                maxLength={60}
                                issue={findFieldIssue(issues, 'mission_title')}
                                dataTest="field-mission_title"
                                onChange={(val) =>
                                    updateData({ mission_title: val })
                                }
                            />

                            <FieldWrapper
                                label={t('admin.pageEditor.prop.missionIcon')}
                            >
                                <Select
                                    value={missionIcon}
                                    onValueChange={(val) =>
                                        updateData({ mission_icon: val })
                                    }
                                >
                                    <SelectTrigger
                                        className="w-full rounded-xl"
                                        data-test="field-mission_icon"
                                    >
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {MISSION_ICON_OPTIONS.map((opt) => (
                                            <SelectItem key={opt} value={opt}>
                                                <span className="inline-flex items-center gap-2">
                                                    <MissionIcon
                                                        icon={
                                                            opt as MissionIconKey
                                                        }
                                                        size={14}
                                                    />
                                                    <span>{opt}</span>
                                                </span>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </FieldWrapper>
                        </div>

                        {renderRepeatableListHeader(
                            t('admin.pageEditor.field.missionItems', {
                                count: missionItems.length,
                            }),
                            missionItems.length,
                            limits.max,
                            t('admin.pageEditor.action.addMission'),
                            () => {
                                const nextItem = createDefaultMissionItem();
                                updateRepeatableArray('mission_items', [
                                    ...missionItems,
                                    nextItem,
                                ]);
                                expandItem(nextItem.id as string);
                            },
                            'add-mission-item',
                        )}

                        {missionIssue ? (
                            <p className="text-xs font-medium text-destructive">
                                {formatValidationIssue(missionIssue, t)}
                            </p>
                        ) : null}

                        <div className="space-y-3">
                            {missionItems.map((item, idx) => {
                                const itemId =
                                    readStringValue(item.id) ??
                                    `mission-${idx}`;
                                const isActive =
                                    readBooleanValue(item.is_active) ?? true;
                                const rawHtml =
                                    typeof item.text_html === 'string'
                                        ? item.text_html
                                        : '';
                                const summaryText =
                                    extractSafeRichTextParagraphs(rawHtml).join(
                                        ' ',
                                    ) ||
                                    t('admin.pageEditor.form.missionIndex', {
                                        index: idx + 1,
                                    });
                                const updateItem = (
                                    patch: Record<string, unknown>,
                                ) => {
                                    const next = [...missionItems];
                                    next[idx] = { ...item, ...patch };
                                    updateRepeatableArray(
                                        'mission_items',
                                        next,
                                    );
                                };

                                return (
                                    <RepeatableItemCard
                                        key={itemId}
                                        index={idx}
                                        total={missionItems.length}
                                        title={summaryText}
                                        isActive={isActive}
                                        issueCount={countPrefixIssues(
                                            issues,
                                            `mission_items.${idx}`,
                                        )}
                                        canMoveUp={idx > 0}
                                        canMoveDown={
                                            idx < missionItems.length - 1
                                        }
                                        canDuplicate={
                                            missionItems.length < limits.max
                                        }
                                        canDelete={
                                            missionItems.length > limits.min
                                        }
                                        expanded={Boolean(expandedIds[itemId])}
                                        onToggleExpand={() =>
                                            toggleExpand(itemId)
                                        }
                                        onToggleActive={() =>
                                            updateItem({ is_active: !isActive })
                                        }
                                        onMoveUp={() =>
                                            updateRepeatableArray(
                                                'mission_items',
                                                moveArrayItem(
                                                    missionItems,
                                                    idx,
                                                    idx - 1,
                                                ),
                                            )
                                        }
                                        onMoveDown={() =>
                                            updateRepeatableArray(
                                                'mission_items',
                                                moveArrayItem(
                                                    missionItems,
                                                    idx,
                                                    idx + 1,
                                                ),
                                            )
                                        }
                                        onDuplicate={() => {
                                            const copy =
                                                duplicateRepeatableItem(item);
                                            const next = [...missionItems];
                                            next.splice(idx + 1, 0, copy);
                                            updateRepeatableArray(
                                                'mission_items',
                                                next,
                                            );
                                            expandItem(copy.id as string);
                                        }}
                                        onDelete={() =>
                                            updateRepeatableArray(
                                                'mission_items',
                                                missionItems.filter(
                                                    (_, i) => i !== idx,
                                                ),
                                            )
                                        }
                                        dataTestPrefix="mission-item"
                                    >
                                        <RestrictedRichTextField
                                            label={t(
                                                'admin.pageEditor.prop.textHtml',
                                            )}
                                            value={rawHtml}
                                            mode="inline"
                                            maxLength={500}
                                            issue={findFieldIssue(
                                                issues,
                                                `mission_items.${idx}.text_html`,
                                            )}
                                            dataTest={`mission-item-${idx}-text_html`}
                                            onChange={(val) =>
                                                updateItem({ text_html: val })
                                            }
                                        />
                                    </RepeatableItemCard>
                                );
                            })}
                        </div>
                    </div>
                );
            }

            case 'company_values': {
                const items = readArrayValue(data.items).filter(isPlainRecord);
                const photos = readArrayValue(data.photos).filter(
                    isPlainRecord,
                );
                const itemLimits =
                    REPEATABLE_ARRAY_LIMITS['company_values.items'];
                const photoLimits =
                    REPEATABLE_ARRAY_LIMITS['company_values.photos'];
                const itemsIssue = findFieldIssue(issues, 'items');

                return (
                    <div className="space-y-5">
                        {renderSectionHeaderFields()}

                        {renderRepeatableListHeader(
                            t('admin.pageEditor.field.repeatableItems', {
                                count: items.length,
                            }),
                            items.length,
                            itemLimits.max,
                            t('admin.pageEditor.action.addItem'),
                            () => {
                                const nextItem =
                                    createDefaultCompanyValueItem();
                                updateRepeatableArray('items', [
                                    ...items,
                                    nextItem,
                                ]);
                                expandItem(nextItem.id as string);
                            },
                            'add-company_values-item',
                        )}

                        {itemsIssue ? (
                            <p className="text-xs font-medium text-destructive">
                                {formatValidationIssue(itemsIssue, t)}
                            </p>
                        ) : null}

                        <div className="space-y-3">
                            {items.map((item, idx) => {
                                const itemId =
                                    readStringValue(item.id) ?? `val-${idx}`;
                                const isActive =
                                    readBooleanValue(item.is_active) ?? true;
                                const updateItem = (
                                    patch: Record<string, unknown>,
                                ) => {
                                    const next = [...items];
                                    next[idx] = { ...item, ...patch };
                                    updateRepeatableArray('items', next);
                                };

                                return (
                                    <RepeatableItemCard
                                        key={itemId}
                                        index={idx}
                                        total={items.length}
                                        title={
                                            readStringValue(item.label) ??
                                            t(
                                                'admin.pageEditor.form.itemIndex',
                                                { index: idx + 1 },
                                            )
                                        }
                                        subtitle={readStringValue(
                                            item.description,
                                        )}
                                        isActive={isActive}
                                        issueCount={countPrefixIssues(
                                            issues,
                                            `items.${idx}`,
                                        )}
                                        canMoveUp={idx > 0}
                                        canMoveDown={idx < items.length - 1}
                                        canDuplicate={
                                            items.length < itemLimits.max
                                        }
                                        canDelete={
                                            items.length > itemLimits.min
                                        }
                                        expanded={Boolean(expandedIds[itemId])}
                                        onToggleExpand={() =>
                                            toggleExpand(itemId)
                                        }
                                        onToggleActive={() =>
                                            updateItem({ is_active: !isActive })
                                        }
                                        onMoveUp={() =>
                                            updateRepeatableArray(
                                                'items',
                                                moveArrayItem(
                                                    items,
                                                    idx,
                                                    idx - 1,
                                                ),
                                            )
                                        }
                                        onMoveDown={() =>
                                            updateRepeatableArray(
                                                'items',
                                                moveArrayItem(
                                                    items,
                                                    idx,
                                                    idx + 1,
                                                ),
                                            )
                                        }
                                        onDuplicate={() => {
                                            const copy =
                                                duplicateRepeatableItem(item);
                                            const next = [...items];
                                            next.splice(idx + 1, 0, copy);
                                            updateRepeatableArray(
                                                'items',
                                                next,
                                            );
                                            expandItem(copy.id as string);
                                        }}
                                        onDelete={() =>
                                            updateRepeatableArray(
                                                'items',
                                                items.filter(
                                                    (_, i) => i !== idx,
                                                ),
                                            )
                                        }
                                        dataTestPrefix="company_values-item"
                                    >
                                        <TextFieldControl
                                            label={t(
                                                'admin.pageEditor.prop.label',
                                            )}
                                            value={
                                                typeof item.label === 'string'
                                                    ? item.label
                                                    : ''
                                            }
                                            maxLength={60}
                                            issue={findFieldIssue(
                                                issues,
                                                `items.${idx}.label`,
                                            )}
                                            dataTest={`company_values-item-${idx}-label`}
                                            onChange={(val) =>
                                                updateItem({ label: val })
                                            }
                                        />
                                        <TextFieldControl
                                            label={t(
                                                'admin.pageEditor.prop.description',
                                            )}
                                            value={
                                                typeof item.description ===
                                                'string'
                                                    ? item.description
                                                    : ''
                                            }
                                            maxLength={300}
                                            multiline
                                            rows={2}
                                            issue={findFieldIssue(
                                                issues,
                                                `items.${idx}.description`,
                                            )}
                                            dataTest={`company_values-item-${idx}-description`}
                                            onChange={(val) =>
                                                updateItem({ description: val })
                                            }
                                        />
                                    </RepeatableItemCard>
                                );
                            })}
                        </div>

                        {renderRepeatableListHeader(
                            t('admin.pageEditor.field.photos', {
                                count: photos.length,
                            }),
                            photos.length,
                            photoLimits.max,
                            t('admin.pageEditor.action.addPhoto'),
                            () => {
                                const nextPhoto =
                                    createDefaultCompanyValuePhoto();
                                updateRepeatableArray('photos', [
                                    ...photos,
                                    nextPhoto,
                                ]);
                                expandItem(nextPhoto.id as string);
                            },
                            'add-company_values-photo',
                        )}

                        {photos.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                                {t('admin.pageEditor.field.emptyItems')}
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {photos.map((photo, idx) => {
                                    const photoId =
                                        readStringValue(photo.id) ??
                                        `photo-${idx}`;
                                    const isActive =
                                        readBooleanValue(photo.is_active) ??
                                        true;
                                    const updatePhoto = (
                                        patch: Record<string, unknown>,
                                    ) => {
                                        const next = [...photos];
                                        next[idx] = { ...photo, ...patch };
                                        updateRepeatableArray('photos', next);
                                    };

                                    return (
                                        <RepeatableItemCard
                                            key={photoId}
                                            index={idx}
                                            total={photos.length}
                                            title={
                                                readStringValue(photo.alt) ??
                                                t(
                                                    'admin.pageEditor.form.photoIndex',
                                                    { index: idx + 1 },
                                                )
                                            }
                                            isActive={isActive}
                                            issueCount={countPrefixIssues(
                                                issues,
                                                `photos.${idx}`,
                                            )}
                                            canMoveUp={idx > 0}
                                            canMoveDown={
                                                idx < photos.length - 1
                                            }
                                            canDuplicate={
                                                photos.length < photoLimits.max
                                            }
                                            canDelete
                                            expanded={Boolean(
                                                expandedIds[photoId],
                                            )}
                                            onToggleExpand={() =>
                                                toggleExpand(photoId)
                                            }
                                            onToggleActive={() =>
                                                updatePhoto({
                                                    is_active: !isActive,
                                                })
                                            }
                                            onMoveUp={() =>
                                                updateRepeatableArray(
                                                    'photos',
                                                    moveArrayItem(
                                                        photos,
                                                        idx,
                                                        idx - 1,
                                                    ),
                                                )
                                            }
                                            onMoveDown={() =>
                                                updateRepeatableArray(
                                                    'photos',
                                                    moveArrayItem(
                                                        photos,
                                                        idx,
                                                        idx + 1,
                                                    ),
                                                )
                                            }
                                            onDuplicate={() => {
                                                const copy =
                                                    duplicateRepeatableItem(
                                                        photo,
                                                    );
                                                const next = [...photos];
                                                next.splice(idx + 1, 0, copy);
                                                updateRepeatableArray(
                                                    'photos',
                                                    next,
                                                );
                                                expandItem(copy.id as string);
                                            }}
                                            onDelete={() =>
                                                updateRepeatableArray(
                                                    'photos',
                                                    photos.filter(
                                                        (_, i) => i !== idx,
                                                    ),
                                                )
                                            }
                                            dataTestPrefix="company_values-photo"
                                        >
                                            <MediaFieldControl
                                                label={t(
                                                    'admin.pageEditor.field.mediaRef',
                                                )}
                                                mediaId={readNumberValue(
                                                    photo.media_id,
                                                )}
                                                altText={
                                                    typeof photo.alt ===
                                                    'string'
                                                        ? photo.alt
                                                        : ''
                                                }
                                                altMaxLength={255}
                                                mediaReferences={
                                                    mediaReferences
                                                }
                                                onMediaResolved={
                                                    onMediaResolved
                                                }
                                                onChangeMedia={(id, alt) =>
                                                    updatePhoto({
                                                        media_id: id,
                                                        alt: alt ?? '',
                                                    })
                                                }
                                                onChangeAlt={(alt) =>
                                                    updatePhoto({ alt })
                                                }
                                                mediaIssue={findFieldIssue(
                                                    issues,
                                                    `photos.${idx}.media_id`,
                                                )}
                                                altIssue={findFieldIssue(
                                                    issues,
                                                    `photos.${idx}.alt`,
                                                )}
                                                dataTestPrefix={`company_values-photo-${idx}-media`}
                                            />
                                        </RepeatableItemCard>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                );
            }

            case 'contact': {
                return (
                    <div className="space-y-4">
                        <div className="flex items-start gap-2.5 rounded-2xl border border-border/75 bg-muted/25 p-3.5 text-xs text-muted-foreground">
                            <Info className="mt-0.5 size-4 shrink-0 text-brand-primary" />
                            <p>
                                {t('admin.pageEditor.form.contactGlobalNote')}
                            </p>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <TextFieldControl
                                label={t('admin.pageEditor.prop.frontTitle')}
                                value={
                                    typeof data.front_title === 'string'
                                        ? data.front_title
                                        : ''
                                }
                                maxLength={80}
                                issue={findFieldIssue(issues, 'front_title')}
                                dataTest="field-front_title"
                                onChange={(val) =>
                                    updateData({ front_title: val })
                                }
                            />
                            <TextFieldControl
                                label={t('admin.pageEditor.prop.focusLabel')}
                                value={
                                    typeof data.focus_label === 'string'
                                        ? data.focus_label
                                        : ''
                                }
                                maxLength={40}
                                issue={findFieldIssue(issues, 'focus_label')}
                                dataTest="field-focus_label"
                                onChange={(val) =>
                                    updateData({ focus_label: val })
                                }
                            />
                        </div>

                        <TextFieldControl
                            label={t('admin.pageEditor.prop.focusText')}
                            value={
                                typeof data.focus_text === 'string'
                                    ? data.focus_text
                                    : ''
                            }
                            maxLength={200}
                            issue={findFieldIssue(issues, 'focus_text')}
                            dataTest="field-focus_text"
                            onChange={(val) => updateData({ focus_text: val })}
                        />

                        <div className="grid gap-4 sm:grid-cols-3">
                            <TextFieldControl
                                label={t('admin.pageEditor.prop.openFormLabel')}
                                value={
                                    typeof data.open_form_label === 'string'
                                        ? data.open_form_label
                                        : ''
                                }
                                maxLength={40}
                                issue={findFieldIssue(
                                    issues,
                                    'open_form_label',
                                )}
                                dataTest="field-open_form_label"
                                onChange={(val) =>
                                    updateData({ open_form_label: val })
                                }
                            />
                            <TextFieldControl
                                label={t('admin.pageEditor.prop.formTitle')}
                                value={
                                    typeof data.form_title === 'string'
                                        ? data.form_title
                                        : ''
                                }
                                maxLength={80}
                                issue={findFieldIssue(issues, 'form_title')}
                                dataTest="field-form_title"
                                onChange={(val) =>
                                    updateData({ form_title: val })
                                }
                            />
                            <TextFieldControl
                                label={t('admin.pageEditor.prop.submitLabel')}
                                value={
                                    typeof data.submit_label === 'string'
                                        ? data.submit_label
                                        : ''
                                }
                                maxLength={40}
                                issue={findFieldIssue(issues, 'submit_label')}
                                dataTest="field-submit_label"
                                onChange={(val) =>
                                    updateData({ submit_label: val })
                                }
                            />
                        </div>

                        <TextFieldControl
                            label={t('admin.pageEditor.prop.formNote')}
                            value={
                                typeof data.form_note === 'string'
                                    ? data.form_note
                                    : ''
                            }
                            maxLength={240}
                            optional
                            multiline
                            rows={2}
                            issue={findFieldIssue(issues, 'form_note')}
                            dataTest="field-form_note"
                            onChange={(val) =>
                                updateData({ form_note: nullableInput(val) })
                            }
                        />

                        <label className="flex w-fit cursor-pointer items-center gap-2.5 rounded-xl border border-border/75 bg-muted/20 px-3.5 py-2.5 text-xs font-medium text-foreground">
                            <Checkbox
                                checked={
                                    readBooleanValue(data.show_map) ?? true
                                }
                                data-test="field-show_map"
                                onCheckedChange={(checked) =>
                                    updateData({ show_map: checked === true })
                                }
                            />
                            <span>{t('admin.pageEditor.prop.showMap')}</span>
                        </label>
                    </div>
                );
            }

            case 'text_image': {
                const isTextOnly = section.layout === 'text_only';

                return (
                    <div className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <TextFieldControl
                                label={t('admin.pageEditor.prop.heading')}
                                value={
                                    typeof data.heading === 'string'
                                        ? data.heading
                                        : ''
                                }
                                maxLength={120}
                                issue={findFieldIssue(issues, 'heading')}
                                dataTest="field-heading"
                                onChange={(val) => updateData({ heading: val })}
                            />
                            <TextFieldControl
                                label={t(
                                    'admin.pageEditor.prop.titleHighlight',
                                )}
                                value={
                                    typeof data.heading_highlight === 'string'
                                        ? data.heading_highlight
                                        : ''
                                }
                                maxLength={60}
                                optional
                                issue={findFieldIssue(
                                    issues,
                                    'heading_highlight',
                                )}
                                dataTest="field-heading_highlight"
                                onChange={(val) =>
                                    updateData({
                                        heading_highlight: nullableInput(val),
                                    })
                                }
                            />
                        </div>

                        <RestrictedRichTextField
                            label={t('admin.pageEditor.prop.bodyHtml')}
                            value={
                                typeof data.body_html === 'string'
                                    ? data.body_html
                                    : ''
                            }
                            mode="block"
                            maxLength={5000}
                            issue={findFieldIssue(issues, 'body_html')}
                            dataTest="field-body_html"
                            onChange={(val) => updateData({ body_html: val })}
                        />

                        <MediaFieldControl
                            label={t('admin.pageEditor.field.mediaRef')}
                            mediaId={readNumberValue(data.media_id)}
                            altText={
                                typeof data.media_alt === 'string'
                                    ? data.media_alt
                                    : ''
                            }
                            altMaxLength={255}
                            nullable={isTextOnly}
                            disabledHint={
                                isTextOnly
                                    ? t(
                                          'admin.pageEditor.form.textOnlyMediaNote',
                                      )
                                    : undefined
                            }
                            mediaReferences={mediaReferences}
                            onMediaResolved={onMediaResolved}
                            onChangeMedia={(id, alt) =>
                                updateData({
                                    media_id: id,
                                    media_alt: id === null ? null : (alt ?? ''),
                                })
                            }
                            onChangeAlt={(alt) =>
                                updateData({
                                    media_alt: nullableInput(alt),
                                })
                            }
                            mediaIssue={findFieldIssue(issues, 'media_id')}
                            altIssue={findFieldIssue(issues, 'media_alt')}
                            dataTestPrefix="text_image-media"
                        />

                        <CtaFieldGroup
                            title={t('admin.pageEditor.field.cta')}
                            value={data.cta}
                            labelIssue={findFieldIssue(issues, 'cta.label')}
                            urlIssue={findFieldIssue(issues, 'cta.url')}
                            dataTestPrefix="text_image-cta"
                            onChange={(cta) => updateData({ cta })}
                        />
                    </div>
                );
            }

            default:
                return (
                    <div className="space-y-2">
                        <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            {t('admin.pageEditor.field.rawDataFallback')}
                        </h3>
                        <pre className="max-h-72 overflow-auto rounded-xl border border-border/75 bg-muted/40 p-3.5 text-xs text-foreground">
                            {JSON.stringify(data, null, 2)}
                        </pre>
                    </div>
                );
        }
    };

    return (
        <section
            aria-labelledby="section-editor-heading"
            data-test="editor-section-form"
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
                        <AdminStatusBadge tone="brand">
                            {t('admin.pageEditor.form.modeBadge')}
                        </AdminStatusBadge>
                        {issues.length > 0 ? (
                            <AdminStatusBadge tone="pending">
                                <AlertCircle className="size-3" />
                                {t('admin.pageEditor.form.validationSummary', {
                                    count: issues.length,
                                })}
                            </AdminStatusBadge>
                        ) : (
                            <AdminStatusBadge tone="ready">
                                <CheckCircle2 className="size-3" />
                                {t('admin.pageEditor.form.validationClean')}
                            </AdminStatusBadge>
                        )}
                    </div>
                    <h2
                        id="section-editor-heading"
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

            {/* Layout Variant & Visibility Controls */}
            <div className="grid gap-4 rounded-2xl border border-border/75 bg-muted/20 p-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground">
                        {t('admin.pageEditor.field.layoutVariant')}
                    </Label>
                    <Select
                        value={section.layout}
                        onValueChange={(nextLayout) =>
                            onChangeSection({
                                ...section,
                                layout: nextLayout,
                            })
                        }
                    >
                        <SelectTrigger
                            className="w-full rounded-xl bg-card"
                            data-test="section-layout-select"
                        >
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {allowedLayouts.map((layoutOpt) => {
                                const layoutKey =
                                    getSectionLayoutLabelKey(layoutOpt);
                                const layoutLabel = layoutKey
                                    ? t(layoutKey)
                                    : layoutOpt;

                                return (
                                    <SelectItem
                                        key={layoutOpt}
                                        value={layoutOpt}
                                    >
                                        {layoutLabel} ({layoutOpt})
                                    </SelectItem>
                                );
                            })}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground">
                        {t('admin.pageEditor.field.visibility')}
                    </Label>
                    <div className="flex h-9 items-center justify-between rounded-xl border border-input bg-card px-3">
                        <span className="text-xs font-medium text-foreground">
                            {section.is_visible
                                ? t('admin.pageEditor.visibleBadge')
                                : t('admin.pageEditor.hiddenBadge')}
                        </span>
                        <Button
                            type="button"
                            size="sm"
                            variant={
                                section.is_visible ? 'secondary' : 'outline'
                            }
                            disabled={!canToggleVisible}
                            data-test="section-visibility-toggle"
                            onClick={() =>
                                onChangeSection({
                                    ...section,
                                    is_visible: !section.is_visible,
                                })
                            }
                            className="h-7 rounded-full px-2.5 text-[11px]"
                        >
                            {isEssential ? (
                                <Lock className="size-3" />
                            ) : section.is_visible ? (
                                <Eye className="size-3" />
                            ) : (
                                <EyeOff className="size-3" />
                            )}
                            {section.is_visible
                                ? t('admin.pageEditor.visibleBadge')
                                : t('admin.pageEditor.hiddenBadge')}
                        </Button>
                    </div>
                </div>
            </div>

            {/* Section-Specific Typed Fields */}
            {renderBody()}
        </section>
    );
}
