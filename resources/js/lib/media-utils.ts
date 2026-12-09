import type { AdminLocale } from '@/lib/admin-i18n';

export function formatFileSize(bytes: number): string {
    if (!Number.isFinite(bytes) || bytes < 0) {
        return '0 B';
    }

    if (bytes < 1024) {
        return `${bytes} B`;
    }

    const kb = bytes / 1024;
    if (kb < 1024) {
        return `${kb >= 100 ? Math.round(kb) : kb.toFixed(1)} KB`;
    }

    const mb = kb / 1024;

    return `${mb.toFixed(2)} MB`;
}

export function formatMediaTypeLabel(mimeType: string): string {
    switch (mimeType.toLowerCase()) {
        case 'image/png':
            return 'PNG';
        case 'image/jpeg':
            return 'JPEG';
        case 'image/webp':
            return 'WebP';
        case 'image/svg+xml':
            return 'SVG';
        default:
            return mimeType;
    }
}

export function formatMediaDate(
    iso: string | null,
    dateLocale: string,
): string {
    if (!iso) {
        return '—';
    }

    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) {
        return '—';
    }

    return new Intl.DateTimeFormat(dateLocale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(parsed);
}

export function formatDocumentKeyLabel(
    documentKey: string,
    locale: AdminLocale,
): string {
    const labels: Record<AdminLocale, Record<string, string>> = {
        id: {
            home: 'Beranda',
            about: 'Tentang Kami',
            contact: 'Kontak',
            site_settings: 'Pengaturan Global',
        },
        en: {
            home: 'Home',
            about: 'About',
            contact: 'Contact',
            site_settings: 'Global Settings',
        },
    };

    return labels[locale][documentKey] ?? documentKey;
}

export function suggestAltTextFromFilename(filename: string): string {
    const withoutExt = filename.replace(/\.[^.]+$/, '');
    const spaced = withoutExt
        .replace(/[-_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    if (!spaced) {
        return '';
    }

    return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
