import type { AdminTranslationKey } from '@/lib/admin-i18n';

export function formatEditorDateTime(
    iso: string | null,
    dateLocale: string,
): string | null {
    if (!iso) {
        return null;
    }

    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) {
        return null;
    }

    return new Intl.DateTimeFormat(dateLocale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(parsed);
}

const SECTION_TYPE_TRANSLATION_KEYS: Record<string, AdminTranslationKey> = {
    hero_carousel: 'admin.pageEditor.sectionType.hero_carousel',
    services: 'admin.pageEditor.sectionType.services',
    work_process: 'admin.pageEditor.sectionType.work_process',
    clients: 'admin.pageEditor.sectionType.clients',
    tech_stack: 'admin.pageEditor.sectionType.tech_stack',
    portfolio_products: 'admin.pageEditor.sectionType.portfolio_products',
    advantages: 'admin.pageEditor.sectionType.advantages',
    cta: 'admin.pageEditor.sectionType.cta',
    about_hero: 'admin.pageEditor.sectionType.about_hero',
    studio_intro: 'admin.pageEditor.sectionType.studio_intro',
    vision_mission: 'admin.pageEditor.sectionType.vision_mission',
    company_values: 'admin.pageEditor.sectionType.company_values',
    contact: 'admin.pageEditor.sectionType.contact',
    text_image: 'admin.pageEditor.sectionType.text_image',
};

const SECTION_LAYOUT_TRANSLATION_KEYS: Record<string, AdminTranslationKey> = {
    legacy_split: 'admin.pageEditor.layout.legacy_split',
    centered_banner: 'admin.pageEditor.layout.centered_banner',
    grid_3: 'admin.pageEditor.layout.grid_3',
    grid_2: 'admin.pageEditor.layout.grid_2',
    horizontal_steps: 'admin.pageEditor.layout.horizontal_steps',
    chip_wrap: 'admin.pageEditor.layout.chip_wrap',
    grid_compact: 'admin.pageEditor.layout.grid_compact',
    two_col_cards: 'admin.pageEditor.layout.two_col_cards',
    three_col_cards: 'admin.pageEditor.layout.three_col_cards',
    logo_grid_4: 'admin.pageEditor.layout.logo_grid_4',
    logo_grid_3: 'admin.pageEditor.layout.logo_grid_3',
    banner_left: 'admin.pageEditor.layout.banner_left',
    banner_centered: 'admin.pageEditor.layout.banner_centered',
    fixed_right_split: 'admin.pageEditor.layout.fixed_right_split',
    top_banner: 'admin.pageEditor.layout.top_banner',
    image_left_text_right: 'admin.pageEditor.layout.image_left_text_right',
    text_left_image_right: 'admin.pageEditor.layout.text_left_image_right',
    two_col_equal: 'admin.pageEditor.layout.two_col_equal',
    stacked: 'admin.pageEditor.layout.stacked',
    list_left_photos_right: 'admin.pageEditor.layout.list_left_photos_right',
    list_only: 'admin.pageEditor.layout.list_only',
    flip_card_with_map: 'admin.pageEditor.layout.flip_card_with_map',
    split_card_and_map: 'admin.pageEditor.layout.split_card_and_map',
    image_left: 'admin.pageEditor.layout.image_left',
    image_right: 'admin.pageEditor.layout.image_right',
    text_only: 'admin.pageEditor.layout.text_only',
};

export function getSectionTypeLabelKey(
    type: string,
): AdminTranslationKey | null {
    return SECTION_TYPE_TRANSLATION_KEYS[type] ?? null;
}

export function getSectionLayoutLabelKey(
    layout: string,
): AdminTranslationKey | null {
    return SECTION_LAYOUT_TRANSLATION_KEYS[layout] ?? null;
}

export function isPlainRecord(
    value: unknown,
): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readStringValue(value: unknown): string | null {
    return typeof value === 'string' && value.trim() !== '' ? value : null;
}

export function readBooleanValue(value: unknown): boolean | null {
    return typeof value === 'boolean' ? value : null;
}

export function readNumberValue(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function readArrayValue(value: unknown): unknown[] {
    return Array.isArray(value) ? value : [];
}

/**
 * Extract plain readable paragraphs from restricted HTML rich-text strings
 * without invoking dangerouslySetInnerHTML in admin inspection panels.
 */
export function extractSafeRichTextParagraphs(html: string): string[] {
    const withBreaks = html
        .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '');

    const decoded = withBreaks
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");

    return decoded
        .split(/\n+/)
        .map((line) => line.replace(/\s+/g, ' ').trim())
        .filter((line) => line.length > 0);
}
