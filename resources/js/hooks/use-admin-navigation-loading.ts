import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import type { AdminSkeletonVariant } from '@/components/admin/admin-skeletons';

const PUBLIC_PATHS = new Set(['/', '/about', '/contact']);
const TABLE_PATHS = new Set([
    '/admin/inquiries',
    '/admin/activity',
    '/admin/users',
    '/admin/seo',
]);
const PAGE_EDITOR_PATTERN = /^\/admin\/pages\/[^/]+\/edit$/;

function normalizePathname(rawUrl: URL | string): string {
    if (rawUrl instanceof URL) {
        return rawUrl.pathname.replace(/\/+$/, '') || '/';
    }

    try {
        const origin =
            typeof window !== 'undefined'
                ? window.location.origin
                : 'http://localhost';
        const parsed = new URL(rawUrl, origin);

        return parsed.pathname.replace(/\/+$/, '') || '/';
    } catch {
        return rawUrl.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
    }
}

function resolveSkeletonVariant(pathname: string): AdminSkeletonVariant {
    if (pathname === '/dashboard') {
        return 'dashboard';
    }

    if (pathname === '/admin/media') {
        return 'media';
    }

    if (PAGE_EDITOR_PATTERN.test(pathname)) {
        return 'editor';
    }

    if (TABLE_PATHS.has(pathname)) {
        return 'table';
    }

    return 'content';
}

export function useAdminNavigationLoading() {
    const [isNavigating, setIsNavigating] = useState(false);
    const [variant, setVariant] = useState<AdminSkeletonVariant>('content');

    useEffect(() => {
        const stopLoading = () => {
            setIsNavigating(false);
        };

        const removeStart = router.on('start', (event) => {
            const visit = event.detail.visit;

            if (
                visit.prefetch ||
                visit.method.toLowerCase() !== 'get' ||
                (visit.only && visit.only.length > 0)
            ) {
                return;
            }

            const pathname = normalizePathname(visit.url);

            if (PUBLIC_PATHS.has(pathname)) {
                return;
            }

            setVariant(resolveSkeletonVariant(pathname));
            setIsNavigating(true);
        });

        const removeFinish = router.on('finish', stopLoading);
        const removeCancel = router.on('cancel', stopLoading);
        const removeError = router.on('error', stopLoading);
        const removeHttpException = router.on('httpException', stopLoading);
        const removeNetworkError = router.on('networkError', stopLoading);
        const removeNavigate = router.on('navigate', stopLoading);

        return () => {
            removeStart();
            removeFinish();
            removeCancel();
            removeError();
            removeHttpException();
            removeNetworkError();
            removeNavigate();
        };
    }, []);

    return {
        isNavigating,
        variant,
    };
}
