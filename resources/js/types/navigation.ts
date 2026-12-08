import type { InertiaLinkProps } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import type { AdminTranslationKey } from '@/lib/admin-i18n';

export type BreadcrumbItem = {
    title: string;
    titleKey?: AdminTranslationKey;
    href: NonNullable<InertiaLinkProps['href']>;
};

export type NavItem = {
    title: string;
    href: NonNullable<InertiaLinkProps['href']>;
    icon?: LucideIcon | null;
    isActive?: boolean;
    external?: boolean;
};

export type NavGroup = {
    label: string;
    items: NavItem[];
};
