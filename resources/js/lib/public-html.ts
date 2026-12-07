export function isSafeUrl(url: string | null | undefined): boolean {
    if (!url) {
        return false;
    }

    const trimmed = url.trim();

    if (trimmed === '' || trimmed.startsWith('//')) {
        return false;
    }

    if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
        return true;
    }

    try {
        const parsed = new URL(trimmed);

        return (
            parsed.protocol === 'https:' ||
            parsed.protocol === 'http:' ||
            parsed.protocol === 'mailto:' ||
            parsed.protocol === 'tel:'
        );
    } catch {
        return false;
    }
}

export function isExternalUrl(url: string): boolean {
    return url.startsWith('https://') || url.startsWith('http://');
}

export function isAnchorUrl(url: string): boolean {
    return url.startsWith('#');
}

/**
 * Defense-in-depth client-side HTML sanitizer for restricted rich text fields.
 * Server-side sanitization will also enforce the same allowlist in NSV-04.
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

    const doc = new DOMParser().parseFromString(html, 'text/html');

    const sanitizeNode = (node: Node): void => {
        const children = Array.from(node.childNodes);

        for (const child of children) {
            if (child.nodeType !== Node.ELEMENT_NODE) {
                continue;
            }

            const element = child as HTMLElement;

            if (!allowedTags.has(element.tagName)) {
                if (
                    element.tagName === 'SCRIPT' ||
                    element.tagName === 'STYLE' ||
                    element.tagName === 'IFRAME'
                ) {
                    element.remove();
                    continue;
                }

                sanitizeNode(element);
                const fragment = doc.createDocumentFragment();
                while (element.firstChild) {
                    fragment.appendChild(element.firstChild);
                }
                element.replaceWith(fragment);
                continue;
            }

            const attrs = Array.from(element.attributes);
            for (const attr of attrs) {
                if (
                    element.tagName === 'A' &&
                    attr.name.toLowerCase() === 'href'
                ) {
                    if (!isSafeUrl(attr.value)) {
                        element.removeAttribute('href');
                    }
                    continue;
                }

                if (
                    element.tagName === 'A' &&
                    attr.name.toLowerCase() === 'target' &&
                    attr.value === '_blank'
                ) {
                    element.setAttribute('rel', 'noopener noreferrer');
                    continue;
                }

                element.removeAttribute(attr.name);
            }

            sanitizeNode(element);
        }
    };

    sanitizeNode(doc.body);

    return doc.body.innerHTML;
}
