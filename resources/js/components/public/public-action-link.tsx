import { Link } from '@inertiajs/react';
import type { MouseEvent, ReactNode } from 'react';
import { isAnchorUrl, isExternalUrl, isSafeUrl } from '@/lib/public-html';
import { smoothScrollTo } from '@/lib/public-motion';
import {
    resolvePreviewInternalHref,
    usePublicPreview,
} from '@/lib/public-preview-context';

interface PublicActionLinkProps {
    href: string | null | undefined;
    className?: string;
    children: ReactNode;
    onClick?: () => void;
    ariaLabel?: string;
}

export function PublicActionLink({
    href,
    className,
    children,
    onClick,
    ariaLabel,
}: PublicActionLinkProps) {
    const { isPreview, previewMeta } = usePublicPreview();

    if (!isSafeUrl(href)) {
        return (
            <span className={className} aria-label={ariaLabel}>
                {children}
            </span>
        );
    }

    const safeHref = href!.trim();

    if (isAnchorUrl(safeHref)) {
        const handleAnchorClick = (event: MouseEvent<HTMLAnchorElement>) => {
            onClick?.();

            const targetId = safeHref.slice(1);
            if (!targetId) {
                return;
            }

            const targetElement = document.getElementById(targetId);
            if (!targetElement) {
                return;
            }

            event.preventDefault();
            const headerOffset = 80;
            const targetTop =
                targetElement.getBoundingClientRect().top +
                window.scrollY -
                headerOffset;

            smoothScrollTo(targetTop, 1000);
        };

        return (
            <a
                href={safeHref}
                className={className}
                onClick={handleAnchorClick}
                aria-label={ariaLabel}
            >
                {children}
            </a>
        );
    }

    if (isExternalUrl(safeHref)) {
        return (
            <a
                href={safeHref}
                className={className}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClick}
                aria-label={ariaLabel}
            >
                {children}
            </a>
        );
    }

    if (safeHref.startsWith('mailto:') || safeHref.startsWith('tel:')) {
        return (
            <a
                href={safeHref}
                className={className}
                onClick={onClick}
                aria-label={ariaLabel}
            >
                {children}
            </a>
        );
    }

    const resolvedHref = isPreview
        ? resolvePreviewInternalHref(safeHref, previewMeta)
        : safeHref;

    return (
        <Link
            href={resolvedHref}
            className={className}
            onClick={onClick}
            aria-label={ariaLabel}
        >
            {children}
        </Link>
    );
}
