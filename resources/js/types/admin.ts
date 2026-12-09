export type FixedPageKey = 'home' | 'about' | 'contact';

export interface FixedPageSummary {
    key: FixedPageKey;
    title: string;
    path: string;
    essential_section: string;
    summary: string;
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
