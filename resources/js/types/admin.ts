export type FixedPageKey = 'home' | 'about' | 'contact';

export interface FixedPageSummary {
    key: FixedPageKey;
    title: string;
    path: string;
    essential_section: string;
    summary: string;
}

export interface ManagedPageSummary extends FixedPageSummary {
    has_document: boolean;
    has_draft: boolean;
    is_published: boolean;
    has_unpublished_changes: boolean;
    draft_section_count: number;
    draft_visible_section_count: number;
    published_section_count: number;
    draft_updated_at: string | null;
    draft_updated_by: string | null;
    published_at: string | null;
    published_updated_at: string | null;
    published_updated_by: string | null;
}

export interface PageEditorPageInfo extends FixedPageSummary {
    has_document: boolean;
    has_draft: boolean;
    is_published: boolean;
    has_unpublished_changes: boolean;
    lifecycle_token: string | null;
}

export interface EditorSectionEnvelope {
    id: string;
    type: string;
    layout: string;
    is_visible: boolean;
    data: Record<string, unknown>;
}

export interface PageEditorDraftSnapshot {
    id: number;
    state: 'draft';
    concurrency_token: string;
    updated_at: string | null;
    updated_by: string | null;
    content: {
        schema_version: number;
        seo: {
            title: string;
            description: string;
        };
        page_subtitle: string;
        sections: EditorSectionEnvelope[];
    };
}

export interface PageEditorPublishedSnapshot {
    id: number;
    state: 'published';
    published_at: string | null;
    updated_at: string | null;
    updated_by: string | null;
    section_count: number;
    visible_section_count: number;
}

export interface EditorMediaReference {
    id: number;
    original_name: string;
    mime_type: string;
    size: number;
    alt_text: string;
    url: string;
}

export interface AdminUserSummary {
    id: number;
    name: string;
    email: string;
    email_verified_at: string | null;
    created_at: string | null;
}

export type MediaTypeFilter = 'all' | 'png' | 'jpeg' | 'webp' | 'svg';

export type MediaUsageFilter =
    | 'all'
    | 'used'
    | 'unused'
    | 'published'
    | 'draft_only';

export interface MediaUsageItem {
    document_key: string;
    state: 'draft' | 'published';
}

export interface MediaItem {
    id: number;
    original_name: string;
    mime_type: string;
    size: number;
    alt_text: string;
    url: string;
    created_at: string | null;
    updated_at: string | null;
    usage_count: number;
    is_used: boolean;
    is_published: boolean;
    is_draft_only: boolean;
    usages: MediaUsageItem[];
}

export interface MediaPickerItem {
    id: number;
    original_name: string;
    mime_type: string;
    size: number;
    alt_text: string;
    url: string;
    is_used: boolean;
    is_published: boolean;
}

export interface MediaLibraryFilters {
    search: string;
    type: MediaTypeFilter;
    usage: MediaUsageFilter;
}

export interface MediaLibraryStats {
    total: number;
    used: number;
    unused: number;
    published: number;
}

export interface MediaLibraryConstraints {
    max_upload_kb: number;
    allowed_mime_types: string[];
}

export interface PaginatedMediaResponse {
    data: MediaItem[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
}

export type ContactInquiryStatus = 'new' | 'read' | 'contacted' | 'archived';

export type ContactInquiryStatusFilter = 'all' | ContactInquiryStatus;

export interface ContactInquiryItem {
    id: number;
    name: string;
    email: string;
    message: string;
    message_excerpt: string;
    status: ContactInquiryStatus;
    created_at: string | null;
    updated_at: string | null;
}

export interface RecentInquiryItem {
    id: number;
    name: string;
    email: string;
    message_excerpt: string;
    status: ContactInquiryStatus;
    created_at: string | null;
}

export interface ContactInquiryFilters {
    search: string;
    status: ContactInquiryStatusFilter;
}

export interface ContactInquiryStats {
    total: number;
    new: number;
    read: number;
    contacted: number;
    archived: number;
}

export interface PaginatedContactInquiriesResponse {
    data: ContactInquiryItem[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
}
