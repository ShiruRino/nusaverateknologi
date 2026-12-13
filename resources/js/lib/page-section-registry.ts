import {
    extractSafeRichTextParagraphs,
    isPlainRecord,
    readArrayValue,
    readBooleanValue,
    readNumberValue,
    readStringValue,
} from '@/lib/page-editor-utils';
import { hasControlCharacter, isSafeUrl } from '@/lib/public-html';
import type {
    EditorSectionEnvelope,
    FixedPageKey,
    PageEditorDraftSnapshot,
} from '@/types';
import type {
    MissionIconKey,
    ServiceIconKey,
    VisionIconKey,
    WorkProcessIconKey,
} from '@/types/cms';

export type SectionTypeKey =
    | 'hero_carousel'
    | 'services'
    | 'work_process'
    | 'clients'
    | 'tech_stack'
    | 'portfolio_products'
    | 'advantages'
    | 'cta'
    | 'about_hero'
    | 'studio_intro'
    | 'vision_mission'
    | 'company_values'
    | 'contact'
    | 'text_image';

export const ESSENTIAL_SECTION_BY_PAGE: Record<FixedPageKey, SectionTypeKey> = {
    home: 'hero_carousel',
    about: 'about_hero',
    contact: 'contact',
};

export const ALLOWED_ADDITIONAL_SECTIONS: Record<
    FixedPageKey,
    readonly SectionTypeKey[]
> = {
    home: [
        'services',
        'work_process',
        'tech_stack',
        'portfolio_products',
        'clients',
        'advantages',
        'cta',
        'studio_intro',
        'vision_mission',
        'company_values',
        'text_image',
    ],
    about: [
        'studio_intro',
        'vision_mission',
        'company_values',
        'services',
        'work_process',
        'tech_stack',
        'portfolio_products',
        'clients',
        'advantages',
        'cta',
        'text_image',
    ],
    contact: ['cta', 'text_image'],
};

export const ALLOWED_LAYOUTS_BY_TYPE: Record<
    SectionTypeKey,
    readonly string[]
> = {
    hero_carousel: ['legacy_split', 'centered_banner'],
    services: ['grid_3', 'grid_2'],
    work_process: ['grid_3', 'horizontal_steps'],
    tech_stack: ['chip_wrap', 'grid_compact'],
    portfolio_products: ['two_col_cards', 'three_col_cards'],
    clients: ['logo_grid_4', 'logo_grid_3'],
    advantages: ['grid_3', 'grid_2'],
    cta: ['banner_left', 'banner_centered'],
    about_hero: ['fixed_right_split', 'top_banner'],
    studio_intro: ['image_left_text_right', 'text_left_image_right'],
    vision_mission: ['two_col_equal', 'stacked'],
    company_values: ['list_left_photos_right', 'list_only'],
    contact: ['flip_card_with_map', 'split_card_and_map'],
    text_image: ['image_left', 'image_right', 'text_only'],
};

export const SERVICE_ICON_OPTIONS: readonly ServiceIconKey[] = [
    'lightbulb',
    'code',
    'smartphone',
    'puzzle',
    'chart_line',
    'headset',
    'shield',
    'layers',
    'database',
    'globe',
];

export const WORK_PROCESS_ICON_OPTIONS: readonly WorkProcessIconKey[] = [
    'search',
    'pencil_ruler',
    'laptop_code',
    'shield_check',
    'rocket',
    'compass',
    'wrench',
    'check_circle',
];

export const VISION_ICON_OPTIONS: readonly VisionIconKey[] = [
    'eye',
    'compass',
    'sparkles',
];

export const MISSION_ICON_OPTIONS: readonly MissionIconKey[] = [
    'bullseye',
    'target',
    'flag',
    'check_circle',
];

export const PAGE_METADATA_LIMITS = {
    seoTitle: 160,
    seoDescription: 320,
    pageSubtitle: 80,
} as const;

export const REPEATABLE_ARRAY_LIMITS: Record<
    string,
    { min: number; max: number }
> = {
    'hero_carousel.slides': { min: 1, max: 6 },
    'services.items': { min: 1, max: 12 },
    'work_process.items': { min: 1, max: 10 },
    'tech_stack.items': { min: 1, max: 40 },
    'portfolio_products.items': { min: 1, max: 16 },
    'clients.items': { min: 0, max: 24 },
    'advantages.items': { min: 1, max: 12 },
    'vision_mission.mission_items': { min: 1, max: 10 },
    'company_values.items': { min: 1, max: 12 },
    'company_values.photos': { min: 0, max: 4 },
};

export type PageEditorDraftContent = PageEditorDraftSnapshot['content'];

export interface ValidationIssue {
    field: string;
    messageKey:
        | 'required'
        | 'maxLength'
        | 'range'
        | 'invalidUrl'
        | 'mediaRequired'
        | 'minItems'
        | 'activeSlideRequired'
        | 'clientsVisibleEmpty'
        | 'server';
    params?: Record<string, string | number>;
    serverMessage?: string;
}

export interface PageValidationResult {
    metadataIssues: Record<
        'seo.title' | 'seo.description' | 'page_subtitle',
        ValidationIssue | null
    >;
    sectionIssuesById: Record<string, ValidationIssue[]>;
    totalIssues: number;
}

const UUID_V4_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuidV4(value: string): boolean {
    return UUID_V4_REGEX.test(value);
}

export function generateUuidV4(): string {
    if (
        typeof globalThis.crypto !== 'undefined' &&
        typeof globalThis.crypto.randomUUID === 'function'
    ) {
        return globalThis.crypto.randomUUID();
    }

    const bytes = new Uint8Array(16);
    if (
        typeof globalThis.crypto !== 'undefined' &&
        typeof globalThis.crypto.getRandomValues === 'function'
    ) {
        globalThis.crypto.getRandomValues(bytes);
    } else {
        for (let i = 0; i < 16; i += 1) {
            bytes[i] = Math.floor(Math.random() * 256);
        }
    }

    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'));

    return [
        hex.slice(0, 4).join(''),
        hex.slice(4, 6).join(''),
        hex.slice(6, 8).join(''),
        hex.slice(8, 10).join(''),
        hex.slice(10, 16).join(''),
    ].join('-');
}

export function deepClone<T>(value: T): T {
    if (typeof structuredClone === 'function') {
        return structuredClone(value);
    }

    return JSON.parse(JSON.stringify(value)) as T;
}

export function isKnownSectionType(type: string): type is SectionTypeKey {
    return Object.hasOwn(ALLOWED_LAYOUTS_BY_TYPE, type);
}

export function isEssentialSection(
    pageKey: FixedPageKey,
    sectionType: string,
): boolean {
    return ESSENTIAL_SECTION_BY_PAGE[pageKey] === sectionType;
}

export function canAddSectionType(
    pageKey: FixedPageKey,
    sectionType: SectionTypeKey,
): boolean {
    return ALLOWED_ADDITIONAL_SECTIONS[pageKey].includes(sectionType);
}

export function canDeleteSection(
    pageKey: FixedPageKey,
    sectionType: string,
): boolean {
    return !isEssentialSection(pageKey, sectionType);
}

export function canDuplicateSection(
    pageKey: FixedPageKey,
    sectionType: string,
): boolean {
    if (isEssentialSection(pageKey, sectionType)) {
        return false;
    }

    return isKnownSectionType(sectionType)
        ? canAddSectionType(pageKey, sectionType)
        : false;
}

export function canToggleSectionVisibility(
    pageKey: FixedPageKey,
    sectionType: string,
): boolean {
    return !isEssentialSection(pageKey, sectionType);
}

export function canMoveSection(
    pageKey: FixedPageKey,
    sections: readonly EditorSectionEnvelope[],
    fromIndex: number,
    direction: 'up' | 'down',
): boolean {
    const target = sections[fromIndex];
    if (!target || isEssentialSection(pageKey, target.type)) {
        return false;
    }

    const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= sections.length) {
        return false;
    }

    const destination = sections[toIndex];
    if (destination && isEssentialSection(pageKey, destination.type)) {
        return false;
    }

    return true;
}

export function moveArrayItem<T>(
    items: readonly T[],
    fromIndex: number,
    toIndex: number,
): T[] {
    if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= items.length ||
        toIndex >= items.length ||
        fromIndex === toIndex
    ) {
        return [...items];
    }

    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);

    return next;
}

export function createDefaultHeroSlide(): Record<string, unknown> {
    return {
        id: generateUuidV4(),
        is_active: true,
        eyebrow: 'Nusavera Software Studio',
        title: 'Build Secure Products',
        title_highlight: 'With Precision',
        subtitle:
            'Merancang sistem digital, aplikasi web, dan integrasi API yang scalable serta aman.',
        background_media_id: null,
        background_alt: '',
        primary_cta: {
            label: 'Start a Project',
            url: '/contact',
        },
        secondary_cta: null,
    };
}

export function createDefaultServiceItem(): Record<string, unknown> {
    return {
        id: generateUuidV4(),
        is_active: true,
        icon: 'code',
        title: 'Custom Web Development',
        description:
            'Pengembangan aplikasi web modern yang cepat, aman, dan mudah dirawat.',
    };
}

export function createDefaultWorkProcessItem(): Record<string, unknown> {
    return {
        id: generateUuidV4(),
        is_active: true,
        icon: 'search',
        title: 'Discovery & Architecture',
        description:
            'Menyelaraskan kebutuhan bisnis, arsitektur sistem, dan prioritas rilis.',
    };
}

export function createDefaultTechStackItem(): Record<string, unknown> {
    return {
        id: generateUuidV4(),
        is_active: true,
        name: 'Laravel',
        icon_media_id: null,
        icon_alt: '',
    };
}

export function createDefaultPortfolioItem(): Record<string, unknown> {
    return {
        id: generateUuidV4(),
        is_active: true,
        category: 'Digital Platform',
        title: 'New Product Showcase',
        description:
            'Solusi sistem operasional yang terintegrasi untuk kebutuhan bisnis modern.',
        thumbnail_media_id: null,
        thumbnail_alt: null,
        url: null,
    };
}

export function createDefaultClientItem(): Record<string, unknown> {
    return {
        id: generateUuidV4(),
        is_active: true,
        name: 'Client Partner',
        logo_media_id: null,
        logo_alt: '',
        url: null,
    };
}

export function createDefaultAdvantageItem(): Record<string, unknown> {
    return {
        id: generateUuidV4(),
        is_active: true,
        title: 'Security-Aware Architecture',
        description:
            'Validasi ketat, isolasi data, dan standar engineering yang terjaga sejak awal.',
    };
}

export function createDefaultMissionItem(): Record<string, unknown> {
    return {
        id: generateUuidV4(),
        is_active: true,
        text_html:
            'Menghadirkan solusi perangkat lunak yang <strong>andal</strong> dan <em>scalable</em>.',
    };
}

export function createDefaultCompanyValueItem(): Record<string, unknown> {
    return {
        id: generateUuidV4(),
        is_active: true,
        label: 'Reliability,',
        description:
            'menjaga stabilitas sistem dan konsistensi kualitas engineering.',
    };
}

export function createDefaultCompanyValuePhoto(): Record<string, unknown> {
    return {
        id: generateUuidV4(),
        is_active: true,
        media_id: null,
        alt: '',
    };
}

export function createDefaultSection(
    type: SectionTypeKey,
): EditorSectionEnvelope {
    const id = generateUuidV4();
    const layout = ALLOWED_LAYOUTS_BY_TYPE[type][0];

    switch (type) {
        case 'hero_carousel':
            return {
                id,
                type,
                layout,
                is_visible: true,
                data: {
                    autoplay_ms: 4500,
                    show_code_panel: true,
                    location_badge_label: 'Based In Indonesia',
                    location_badge_url: 'https://www.google.com/maps/',
                    slides: [createDefaultHeroSlide()],
                },
            };
        case 'services':
            return {
                id,
                type,
                layout,
                is_visible: true,
                data: {
                    title: 'Services',
                    title_highlight: 'Nusavera',
                    description:
                        'Layanan pengembangan produk digital end-to-end untuk bisnis modern.',
                    items: [createDefaultServiceItem()],
                },
            };
        case 'work_process':
            return {
                id,
                type,
                layout,
                is_visible: true,
                data: {
                    title: 'Work',
                    title_highlight: 'Process',
                    description:
                        'Tahapan kerja terstruktur dari riset kebutuhan hingga rilis produksi.',
                    items: [createDefaultWorkProcessItem()],
                },
            };
        case 'tech_stack':
            return {
                id,
                type,
                layout,
                is_visible: true,
                data: {
                    title: 'Tech',
                    title_highlight: 'Stack',
                    description:
                        'Teknologi utama yang digunakan untuk membangun sistem yang tangguh.',
                    items: [createDefaultTechStackItem()],
                },
            };
        case 'portfolio_products':
            return {
                id,
                type,
                layout,
                is_visible: true,
                data: {
                    title: 'Portfolio',
                    title_highlight: null,
                    description:
                        'Produk unggulan dan studi kasus sistem yang telah dikembangkan.',
                    subheading: 'FLAGSHIP PRODUCTS',
                    items: [createDefaultPortfolioItem()],
                },
            };
        case 'clients':
            return {
                id,
                type,
                layout,
                is_visible: true,
                data: {
                    title: 'Our',
                    title_highlight: 'Clients',
                    description:
                        'Organisasi dan mitra bisnis yang bekerja sama dengan Nusavera.',
                    items: [createDefaultClientItem()],
                },
            };
        case 'advantages':
            return {
                id,
                type,
                layout,
                is_visible: true,
                data: {
                    title: 'Why',
                    title_highlight: 'Nusavera',
                    description:
                        'Keunggulan pendekatan engineering dan desain produk kami.',
                    items: [createDefaultAdvantageItem()],
                },
            };
        case 'cta':
            return {
                id,
                type,
                layout,
                is_visible: true,
                data: {
                    heading: 'Ready to Start Your Project?',
                    description:
                        'Diskusikan kebutuhan produk digital Anda bersama tim Nusavera.',
                    button_label: 'Contact Nusavera',
                    button_url: '/contact',
                },
            };
        case 'about_hero':
            return {
                id,
                type,
                layout,
                is_visible: true,
                data: {
                    title: 'About\nNusavera',
                    subtitle:
                        'Software development studio for secure, scalable, and business-ready digital products.',
                    background_media_id: null,
                    background_alt: '',
                },
            };
        case 'studio_intro':
            return {
                id,
                type,
                layout,
                is_visible: true,
                data: {
                    section_title: 'Software Studio For Secure Products',
                    section_title_highlight: null,
                    section_description:
                        'Profil singkat dan kapabilitas rekayasa perangkat lunak Nusavera.',
                    intro_heading: 'INTRODUCTION',
                    intro_highlight: 'Nusavera',
                    body_html:
                        '<p>Nusavera Teknologi mengembangkan solusi perangkat lunak yang terstruktur, aman, dan siap mendukung operasional bisnis.</p>',
                    image_media_id: null,
                    image_alt: '',
                },
            };
        case 'vision_mission':
            return {
                id,
                type,
                layout,
                is_visible: true,
                data: {
                    title: 'Vision & Mission',
                    title_highlight: null,
                    description:
                        'Arah jangka panjang dan komitmen kualitas layanan Nusavera.',
                    vision_title: 'Vision',
                    vision_icon: 'eye',
                    vision_text:
                        'Menjadi mitra teknologi tepercaya yang menghadirkan solusi digital berdampak nyata.',
                    mission_title: 'Mission',
                    mission_icon: 'bullseye',
                    mission_items: [createDefaultMissionItem()],
                },
            };
        case 'company_values':
            return {
                id,
                type,
                layout,
                is_visible: true,
                data: {
                    title: 'NUSAVERA',
                    title_highlight: '"SUPORTIF"',
                    description:
                        'Nilai kerja yang menjaga kualitas kolaborasi dan produk.',
                    items: [createDefaultCompanyValueItem()],
                    photos: [],
                },
            };
        case 'contact':
            return {
                id,
                type,
                layout,
                is_visible: true,
                data: {
                    front_title: 'Contact Nusavera',
                    focus_label: 'Focus',
                    focus_text:
                        'Web, mobile, dashboard, API, and secure systems',
                    open_form_label: 'Start a Project',
                    form_title: 'Project Inquiry',
                    submit_label: 'Send Message',
                    form_note: null,
                    show_map: true,
                },
            };
        case 'text_image':
            return {
                id,
                type,
                layout,
                is_visible: true,
                data: {
                    heading: 'Custom Digital Solutions',
                    heading_highlight: 'Nusavera',
                    body_html:
                        '<p>Ceritakan tantangan operasional atau produk yang ingin Anda bangun bersama tim engineering kami.</p>',
                    media_id: null,
                    media_alt: null,
                    cta: null,
                },
            };
    }
}

export function regenerateRepeatableIds(
    items: readonly unknown[],
): Record<string, unknown>[] {
    return items.filter(isPlainRecord).map((item) => ({
        ...deepClone(item),
        id: generateUuidV4(),
    }));
}

export function duplicateSectionEnvelope(
    section: EditorSectionEnvelope,
): EditorSectionEnvelope {
    const cloned = deepClone(section);
    cloned.id = generateUuidV4();

    if (isPlainRecord(cloned.data)) {
        for (const arrayKey of ['slides', 'items', 'mission_items', 'photos']) {
            if (Array.isArray(cloned.data[arrayKey])) {
                cloned.data[arrayKey] = regenerateRepeatableIds(
                    cloned.data[arrayKey] as unknown[],
                );
            }
        }
    }

    return cloned;
}

export function duplicateRepeatableItem(
    item: Record<string, unknown>,
): Record<string, unknown> {
    return {
        ...deepClone(item),
        id: generateUuidV4(),
    };
}

/**
 * Normalize associative object keys recursively while keeping list order intact.
 * Mirrors App\Services\PageContentSnapshotService::normalizeForComparison().
 */
export function normalizeForComparison(value: unknown): unknown {
    if (Array.isArray(value)) {
        return value.map((item) => normalizeForComparison(item));
    }

    if (isPlainRecord(value)) {
        const sorted: Record<string, unknown> = {};
        const keys = Object.keys(value).sort();

        for (const key of keys) {
            sorted[key] = normalizeForComparison(value[key]);
        }

        return sorted;
    }

    return value;
}

export function arePageContentsEqual(
    left: PageEditorDraftContent | null,
    right: PageEditorDraftContent | null,
): boolean {
    if (left === right) {
        return true;
    }

    if (!left || !right) {
        return false;
    }

    return (
        JSON.stringify(normalizeForComparison(left)) ===
        JSON.stringify(normalizeForComparison(right))
    );
}

function checkRequiredText(
    issues: ValidationIssue[],
    field: string,
    raw: unknown,
    maxLength: number,
): void {
    const str = typeof raw === 'string' ? raw : '';
    if (str.trim() === '') {
        issues.push({ field, messageKey: 'required' });
        return;
    }

    if (str.length > maxLength) {
        issues.push({
            field,
            messageKey: 'maxLength',
            params: { max: maxLength },
        });
    }
}

function checkNullableText(
    issues: ValidationIssue[],
    field: string,
    raw: unknown,
    maxLength: number,
): void {
    if (raw === null || raw === undefined) {
        return;
    }

    if (typeof raw === 'string' && raw.length > maxLength) {
        issues.push({
            field,
            messageKey: 'maxLength',
            params: { max: maxLength },
        });
    }
}

function checkOptionalSafeUrl(
    issues: ValidationIssue[],
    field: string,
    raw: unknown,
): void {
    if (typeof raw !== 'string') {
        return;
    }

    if (hasControlCharacter(raw)) {
        issues.push({ field, messageKey: 'invalidUrl' });
        return;
    }

    const str = readStringValue(raw);
    if (str !== null && !isSafeUrl(str)) {
        issues.push({ field, messageKey: 'invalidUrl' });
    }
}

function checkRequiredSafeUrl(
    issues: ValidationIssue[],
    field: string,
    raw: unknown,
): void {
    if (typeof raw !== 'string') {
        issues.push({ field, messageKey: 'required' });
        return;
    }

    if (hasControlCharacter(raw)) {
        issues.push({ field, messageKey: 'invalidUrl' });
        return;
    }

    const str = raw.trim();
    if (str === '') {
        issues.push({ field, messageKey: 'required' });
        return;
    }

    if (!isSafeUrl(str)) {
        issues.push({ field, messageKey: 'invalidUrl' });
    }
}

function checkRequiredMedia(
    issues: ValidationIssue[],
    field: string,
    raw: unknown,
): void {
    const num = readNumberValue(raw);
    if (num === null || !Number.isInteger(num) || num <= 0) {
        issues.push({ field, messageKey: 'mediaRequired' });
    }
}

function checkNullableCta(
    issues: ValidationIssue[],
    prefix: string,
    raw: unknown,
): void {
    if (raw === null || raw === undefined) {
        return;
    }

    if (!isPlainRecord(raw)) {
        return;
    }

    checkRequiredText(issues, `${prefix}.label`, raw.label, 40);
    checkRequiredSafeUrl(issues, `${prefix}.url`, raw.url);
}

function checkRequiredRichText(
    issues: ValidationIssue[],
    field: string,
    raw: unknown,
    maxLength: number,
): void {
    const str = typeof raw === 'string' ? raw : '';
    const plainLines = extractSafeRichTextParagraphs(str);

    if (str.trim() === '' || plainLines.length === 0) {
        issues.push({ field, messageKey: 'required' });
        return;
    }

    if (str.length > maxLength) {
        issues.push({
            field,
            messageKey: 'maxLength',
            params: { max: maxLength },
        });
    }
}

export function validateSection(
    pageKey: FixedPageKey,
    section: EditorSectionEnvelope,
): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const data = isPlainRecord(section.data) ? section.data : {};

    switch (section.type) {
        case 'hero_carousel': {
            const autoplay = readNumberValue(data.autoplay_ms);
            if (
                autoplay === null ||
                !Number.isInteger(autoplay) ||
                autoplay < 0 ||
                autoplay > 15000
            ) {
                issues.push({
                    field: 'autoplay_ms',
                    messageKey: 'range',
                    params: { min: 0, max: 15000 },
                });
            }

            checkNullableText(
                issues,
                'location_badge_label',
                data.location_badge_label,
                60,
            );
            checkOptionalSafeUrl(
                issues,
                'location_badge_url',
                data.location_badge_url,
            );
            checkNullableText(
                issues,
                'coordinate_lat',
                data.coordinate_lat,
                30,
            );
            checkNullableText(
                issues,
                'coordinate_lng',
                data.coordinate_lng,
                30,
            );
            checkNullableText(issues, 'explore_label', data.explore_label, 60);
            checkOptionalSafeUrl(issues, 'explore_url', data.explore_url);

            const slides = readArrayValue(data.slides).filter(isPlainRecord);
            if (slides.length < 1) {
                issues.push({
                    field: 'slides',
                    messageKey: 'minItems',
                    params: { min: 1 },
                });
            } else if (
                !slides.some(
                    (slide) => readBooleanValue(slide.is_active) ?? true,
                )
            ) {
                issues.push({
                    field: 'slides',
                    messageKey: 'activeSlideRequired',
                });
            }

            slides.forEach((slide, idx) => {
                checkRequiredText(
                    issues,
                    `slides.${idx}.eyebrow`,
                    slide.eyebrow,
                    80,
                );
                checkRequiredText(
                    issues,
                    `slides.${idx}.title`,
                    slide.title,
                    120,
                );
                checkNullableText(
                    issues,
                    `slides.${idx}.title_highlight`,
                    slide.title_highlight,
                    80,
                );
                checkRequiredText(
                    issues,
                    `slides.${idx}.subtitle`,
                    slide.subtitle,
                    400,
                );
                checkRequiredMedia(
                    issues,
                    `slides.${idx}.background_media_id`,
                    slide.background_media_id,
                );
                checkRequiredText(
                    issues,
                    `slides.${idx}.background_alt`,
                    slide.background_alt,
                    255,
                );
                checkNullableCta(
                    issues,
                    `slides.${idx}.primary_cta`,
                    slide.primary_cta,
                );
                checkNullableCta(
                    issues,
                    `slides.${idx}.secondary_cta`,
                    slide.secondary_cta,
                );
            });
            break;
        }
        case 'services': {
            checkRequiredText(issues, 'title', data.title, 80);
            checkNullableText(
                issues,
                'title_highlight',
                data.title_highlight,
                60,
            );
            checkNullableText(issues, 'description', data.description, 300);

            const items = readArrayValue(data.items).filter(isPlainRecord);
            if (items.length < 1) {
                issues.push({
                    field: 'items',
                    messageKey: 'minItems',
                    params: { min: 1 },
                });
            }
            items.forEach((item, idx) => {
                checkRequiredText(issues, `items.${idx}.icon`, item.icon, 40);
                checkRequiredText(
                    issues,
                    `items.${idx}.title`,
                    item.title,
                    100,
                );
                checkRequiredText(
                    issues,
                    `items.${idx}.description`,
                    item.description,
                    400,
                );
            });
            break;
        }
        case 'work_process': {
            checkRequiredText(issues, 'title', data.title, 80);
            checkNullableText(
                issues,
                'title_highlight',
                data.title_highlight,
                60,
            );
            checkNullableText(issues, 'description', data.description, 300);

            const items = readArrayValue(data.items).filter(isPlainRecord);
            if (items.length < 1) {
                issues.push({
                    field: 'items',
                    messageKey: 'minItems',
                    params: { min: 1 },
                });
            }
            items.forEach((item, idx) => {
                checkRequiredText(issues, `items.${idx}.icon`, item.icon, 40);
                checkRequiredText(
                    issues,
                    `items.${idx}.title`,
                    item.title,
                    100,
                );
                checkRequiredText(
                    issues,
                    `items.${idx}.description`,
                    item.description,
                    400,
                );
            });
            break;
        }
        case 'tech_stack': {
            checkRequiredText(issues, 'title', data.title, 80);
            checkNullableText(
                issues,
                'title_highlight',
                data.title_highlight,
                60,
            );
            checkNullableText(issues, 'description', data.description, 300);

            const items = readArrayValue(data.items).filter(isPlainRecord);
            if (items.length < 1) {
                issues.push({
                    field: 'items',
                    messageKey: 'minItems',
                    params: { min: 1 },
                });
            }
            items.forEach((item, idx) => {
                checkRequiredText(issues, `items.${idx}.name`, item.name, 60);
                checkRequiredMedia(
                    issues,
                    `items.${idx}.icon_media_id`,
                    item.icon_media_id,
                );
                checkRequiredText(
                    issues,
                    `items.${idx}.icon_alt`,
                    item.icon_alt,
                    120,
                );
            });
            break;
        }
        case 'portfolio_products': {
            checkRequiredText(issues, 'title', data.title, 80);
            checkNullableText(
                issues,
                'title_highlight',
                data.title_highlight,
                60,
            );
            checkNullableText(issues, 'description', data.description, 300);
            checkNullableText(issues, 'subheading', data.subheading, 80);

            const items = readArrayValue(data.items).filter(isPlainRecord);
            if (items.length < 1) {
                issues.push({
                    field: 'items',
                    messageKey: 'minItems',
                    params: { min: 1 },
                });
            }
            items.forEach((item, idx) => {
                checkRequiredText(
                    issues,
                    `items.${idx}.category`,
                    item.category,
                    80,
                );
                checkRequiredText(
                    issues,
                    `items.${idx}.title`,
                    item.title,
                    100,
                );
                checkRequiredText(
                    issues,
                    `items.${idx}.description`,
                    item.description,
                    400,
                );
                const thumbId = readNumberValue(item.thumbnail_media_id);
                if (thumbId !== null && thumbId > 0) {
                    checkRequiredText(
                        issues,
                        `items.${idx}.thumbnail_alt`,
                        item.thumbnail_alt,
                        255,
                    );
                } else {
                    checkNullableText(
                        issues,
                        `items.${idx}.thumbnail_alt`,
                        item.thumbnail_alt,
                        255,
                    );
                }
                checkOptionalSafeUrl(issues, `items.${idx}.url`, item.url);
            });
            break;
        }
        case 'clients': {
            checkRequiredText(issues, 'title', data.title, 80);
            checkNullableText(
                issues,
                'title_highlight',
                data.title_highlight,
                60,
            );
            checkNullableText(issues, 'description', data.description, 300);

            const items = readArrayValue(data.items).filter(isPlainRecord);
            if (section.is_visible && items.length < 1) {
                issues.push({
                    field: 'items',
                    messageKey: 'clientsVisibleEmpty',
                });
            }
            items.forEach((item, idx) => {
                checkRequiredText(issues, `items.${idx}.name`, item.name, 80);
                checkRequiredMedia(
                    issues,
                    `items.${idx}.logo_media_id`,
                    item.logo_media_id,
                );
                checkRequiredText(
                    issues,
                    `items.${idx}.logo_alt`,
                    item.logo_alt,
                    120,
                );
                checkOptionalSafeUrl(issues, `items.${idx}.url`, item.url);
            });
            break;
        }
        case 'advantages': {
            checkRequiredText(issues, 'title', data.title, 80);
            checkNullableText(
                issues,
                'title_highlight',
                data.title_highlight,
                60,
            );
            checkNullableText(issues, 'description', data.description, 300);

            const items = readArrayValue(data.items).filter(isPlainRecord);
            if (items.length < 1) {
                issues.push({
                    field: 'items',
                    messageKey: 'minItems',
                    params: { min: 1 },
                });
            }
            items.forEach((item, idx) => {
                checkRequiredText(
                    issues,
                    `items.${idx}.title`,
                    item.title,
                    100,
                );
                checkRequiredText(
                    issues,
                    `items.${idx}.description`,
                    item.description,
                    400,
                );
            });
            break;
        }
        case 'cta': {
            checkRequiredText(issues, 'heading', data.heading, 120);
            checkNullableText(issues, 'description', data.description, 400);
            checkRequiredText(issues, 'button_label', data.button_label, 40);
            checkRequiredSafeUrl(issues, 'button_url', data.button_url);
            break;
        }
        case 'about_hero': {
            checkRequiredText(issues, 'title', data.title, 100);
            checkRequiredText(issues, 'subtitle', data.subtitle, 300);
            checkRequiredMedia(
                issues,
                'background_media_id',
                data.background_media_id,
            );
            checkRequiredText(
                issues,
                'background_alt',
                data.background_alt,
                255,
            );
            break;
        }
        case 'studio_intro': {
            checkRequiredText(issues, 'section_title', data.section_title, 100);
            checkNullableText(
                issues,
                'section_title_highlight',
                data.section_title_highlight,
                60,
            );
            checkNullableText(
                issues,
                'section_description',
                data.section_description,
                300,
            );
            checkRequiredText(issues, 'intro_heading', data.intro_heading, 80);
            checkNullableText(
                issues,
                'intro_highlight',
                data.intro_highlight,
                60,
            );
            checkRequiredRichText(issues, 'body_html', data.body_html, 5000);
            checkRequiredMedia(issues, 'image_media_id', data.image_media_id);
            checkRequiredText(issues, 'image_alt', data.image_alt, 255);
            break;
        }
        case 'vision_mission': {
            checkRequiredText(issues, 'title', data.title, 80);
            checkNullableText(
                issues,
                'title_highlight',
                data.title_highlight,
                60,
            );
            checkNullableText(issues, 'description', data.description, 300);
            checkRequiredText(issues, 'vision_title', data.vision_title, 60);
            checkRequiredText(issues, 'vision_text', data.vision_text, 1000);
            checkRequiredText(issues, 'mission_title', data.mission_title, 60);

            const missionItems = readArrayValue(data.mission_items).filter(
                isPlainRecord,
            );
            if (missionItems.length < 1) {
                issues.push({
                    field: 'mission_items',
                    messageKey: 'minItems',
                    params: { min: 1 },
                });
            }
            missionItems.forEach((item, idx) => {
                checkRequiredRichText(
                    issues,
                    `mission_items.${idx}.text_html`,
                    item.text_html,
                    500,
                );
            });
            break;
        }
        case 'company_values': {
            checkRequiredText(issues, 'title', data.title, 80);
            checkNullableText(
                issues,
                'title_highlight',
                data.title_highlight,
                60,
            );
            checkNullableText(issues, 'description', data.description, 300);

            const items = readArrayValue(data.items).filter(isPlainRecord);
            if (items.length < 1) {
                issues.push({
                    field: 'items',
                    messageKey: 'minItems',
                    params: { min: 1 },
                });
            }
            items.forEach((item, idx) => {
                checkRequiredText(issues, `items.${idx}.label`, item.label, 60);
                checkRequiredText(
                    issues,
                    `items.${idx}.description`,
                    item.description,
                    300,
                );
            });

            const photos = readArrayValue(data.photos).filter(isPlainRecord);
            photos.forEach((photo, idx) => {
                checkRequiredMedia(
                    issues,
                    `photos.${idx}.media_id`,
                    photo.media_id,
                );
                checkRequiredText(issues, `photos.${idx}.alt`, photo.alt, 255);
            });
            break;
        }
        case 'contact': {
            checkRequiredText(issues, 'front_title', data.front_title, 80);
            checkRequiredText(issues, 'focus_label', data.focus_label, 40);
            checkRequiredText(issues, 'focus_text', data.focus_text, 200);
            checkRequiredText(
                issues,
                'open_form_label',
                data.open_form_label,
                40,
            );
            checkRequiredText(issues, 'form_title', data.form_title, 80);
            checkRequiredText(issues, 'submit_label', data.submit_label, 40);
            checkNullableText(issues, 'form_note', data.form_note, 240);
            break;
        }
        case 'text_image': {
            checkRequiredText(issues, 'heading', data.heading, 120);
            checkNullableText(
                issues,
                'heading_highlight',
                data.heading_highlight,
                60,
            );
            checkRequiredRichText(issues, 'body_html', data.body_html, 5000);

            const mediaId = readNumberValue(data.media_id);
            if (section.layout !== 'text_only') {
                checkRequiredMedia(issues, 'media_id', data.media_id);
            }
            if (mediaId !== null && mediaId > 0) {
                checkRequiredText(issues, 'media_alt', data.media_alt, 255);
            } else {
                checkNullableText(issues, 'media_alt', data.media_alt, 255);
            }
            checkNullableCta(issues, 'cta', data.cta);
            break;
        }
        default: {
            if (
                isEssentialSection(pageKey, section.type) &&
                !section.is_visible
            ) {
                issues.push({ field: 'is_visible', messageKey: 'required' });
            }
        }
    }

    return issues;
}

export function validatePageContent(
    pageKey: FixedPageKey,
    content: PageEditorDraftContent,
): PageValidationResult {
    const metadataIssues: PageValidationResult['metadataIssues'] = {
        'seo.title': null,
        'seo.description': null,
        page_subtitle: null,
    };

    const seoTitleIssues: ValidationIssue[] = [];
    checkRequiredText(
        seoTitleIssues,
        'seo.title',
        content.seo.title,
        PAGE_METADATA_LIMITS.seoTitle,
    );
    metadataIssues['seo.title'] = seoTitleIssues[0] ?? null;

    const seoDescIssues: ValidationIssue[] = [];
    checkRequiredText(
        seoDescIssues,
        'seo.description',
        content.seo.description,
        PAGE_METADATA_LIMITS.seoDescription,
    );
    metadataIssues['seo.description'] = seoDescIssues[0] ?? null;

    const subtitleIssues: ValidationIssue[] = [];
    checkRequiredText(
        subtitleIssues,
        'page_subtitle',
        content.page_subtitle,
        PAGE_METADATA_LIMITS.pageSubtitle,
    );
    metadataIssues.page_subtitle = subtitleIssues[0] ?? null;

    const sectionIssuesById: Record<string, ValidationIssue[]> = {};
    let totalIssues =
        (metadataIssues['seo.title'] ? 1 : 0) +
        (metadataIssues['seo.description'] ? 1 : 0) +
        (metadataIssues.page_subtitle ? 1 : 0);

    for (const section of content.sections) {
        const issues = validateSection(pageKey, section);
        sectionIssuesById[section.id] = issues;
        totalIssues += issues.length;
    }

    return {
        metadataIssues,
        sectionIssuesById,
        totalIssues,
    };
}
