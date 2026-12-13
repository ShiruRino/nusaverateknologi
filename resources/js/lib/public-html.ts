export function hasControlCharacter(stringValue: string): boolean {
    for (let index = 0; index < stringValue.length; index++) {
        const code = stringValue.charCodeAt(index);
        if (code <= 0x1f || code === 0x7f) {
            return true;
        }
    }

    return false;
}

export function isSafeUrl(url: string | null | undefined): boolean {
    if (!url || hasControlCharacter(url)) {
        return false;
    }

    const trimmed = url.trim();

    if (
        trimmed === '' ||
        trimmed.startsWith('//') ||
        trimmed.startsWith('/\\') ||
        trimmed.startsWith('\\\\')
    ) {
        return false;
    }

    if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
        return true;
    }

    try {
        const parsed = new URL(trimmed);

        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
            return parsed.hostname !== '';
        }

        if (parsed.protocol === 'mailto:' || parsed.protocol === 'tel:') {
            return trimmed.slice(parsed.protocol.length).trim() !== '';
        }

        return false;
    } catch {
        return false;
    }
}

export function isExternalUrl(url: string): boolean {
    if (hasControlCharacter(url)) {
        return false;
    }

    const lower = url.trim().toLowerCase();

    return lower.startsWith('https://') || lower.startsWith('http://');
}

export function isAnchorUrl(url: string): boolean {
    if (hasControlCharacter(url)) {
        return false;
    }

    return url.trim().startsWith('#');
}

/**
 * Defense-in-depth client-side HTML sanitizer for restricted rich text fields.
 * Mirrors App\Services\RestrictedHtmlSanitizer on the server.
 */
export function sanitizeRestrictedHtml(
    html: string,
    mode: 'block' | 'inline' = 'block',
): string {
    if (!html) {
        return '';
    }

    if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
        return html
            .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
            .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '');
    }

    const allowedTags =
        mode === 'inline'
            ? new Set(['STRONG', 'EM', 'B', 'I'])
            : new Set([
                  'P',
                  'BR',
                  'STRONG',
                  'B',
                  'EM',
                  'I',
                  'UL',
                  'OL',
                  'LI',
                  'A',
              ]);

    const dropSubtreeTags = new Set([
        'SCRIPT',
        'STYLE',
        'IFRAME',
        'OBJECT',
        'EMBED',
        'SVG',
        'MATH',
        'TEMPLATE',
        'NOSCRIPT',
        'TEXTAREA',
        'TITLE',
    ]);

    const doc = new DOMParser().parseFromString(html, 'text/html');

    const sanitizeNode = (node: Node): void => {
        const children = Array.from(node.childNodes);

        for (const child of children) {
            if (child.nodeType === Node.COMMENT_NODE) {
                child.parentNode?.removeChild(child);
                continue;
            }

            if (child.nodeType !== Node.ELEMENT_NODE) {
                continue;
            }

            const element = child as HTMLElement;

            if (dropSubtreeTags.has(element.tagName)) {
                element.remove();
                continue;
            }

            if (!allowedTags.has(element.tagName)) {
                sanitizeNode(element);
                const fragment = doc.createDocumentFragment();
                while (element.firstChild) {
                    fragment.appendChild(element.firstChild);
                }
                element.replaceWith(fragment);
                continue;
            }

            const rawHref =
                element.tagName === 'A' && mode === 'block'
                    ? element.getAttribute('href')
                    : null;
            const rawTarget =
                element.tagName === 'A' && mode === 'block'
                    ? element.getAttribute('target')
                    : null;

            for (const attr of Array.from(element.attributes)) {
                element.removeAttribute(attr.name);
            }

            if (
                element.tagName === 'A' &&
                mode === 'block' &&
                rawHref !== null &&
                isSafeUrl(rawHref)
            ) {
                const safeHref = rawHref.trim();
                element.setAttribute('href', safeHref);

                const isBlankTarget =
                    rawTarget !== null &&
                    rawTarget.trim().toLowerCase() === '_blank';

                if (isBlankTarget) {
                    element.setAttribute('target', '_blank');
                }

                if (isBlankTarget || isExternalUrl(safeHref)) {
                    element.setAttribute('rel', 'noopener noreferrer');
                }
            }

            sanitizeNode(element);
        }
    };

    sanitizeNode(doc.body);

    return doc.body.innerHTML;
}
