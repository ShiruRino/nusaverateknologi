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
