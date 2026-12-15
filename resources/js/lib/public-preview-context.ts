import { createContext, useContext } from 'react';
import type { PreviewMeta } from '@/types/cms';

export interface PublicPreviewContextValue {
    isPreview: boolean;
    previewMeta: PreviewMeta | null;
}

export const PublicPreviewContext = createContext<PublicPreviewContextValue>({
    isPreview: false,
    previewMeta: null,
});

export function usePublicPreview(): PublicPreviewContextValue {
    return useContext(PublicPreviewContext);
}

/**
 * When viewing private draft previews, rewrite internal fixed-page links
 * (/, /about, /contact — preserving optional #hash) to their authenticated
 * private preview routes so administrators stay inside the draft preview flow.
 */
export function resolvePreviewInternalHref(
    href: string,
    previewMeta: PreviewMeta | null,
): string {
    if (!previewMeta) {
        return href;
    }

    const hashIndex = href.indexOf('#');
    const rawPath = hashIndex >= 0 ? href.slice(0, hashIndex) : href;
    const hash = hashIndex >= 0 ? href.slice(hashIndex) : '';
    const normalizedPath =
        rawPath === '/' ? '/' : rawPath.replace(/\/+$/, '') || '/';

    if (normalizedPath === '/') {
        return `${previewMeta.previewRoutes.home}${hash}`;
    }

    if (normalizedPath === '/about') {
        return `${previewMeta.previewRoutes.about}${hash}`;
    }

    if (normalizedPath === '/contact') {
        return `${previewMeta.previewRoutes.contact}${hash}`;
    }

    return href;
}
