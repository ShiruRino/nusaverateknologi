import { Head } from '@inertiajs/react';
import { SectionRenderer } from '@/components/public/section-renderer';
import {
    CONTACT_PAGE_FIXTURE,
    SITE_SETTINGS_FIXTURE,
} from '@/data/public-fixtures';
import PublicLayout from '@/layouts/public-layout';
import type { PublicPageProps } from '@/types/cms';

export default function PublicContact({
    siteSettings,
    page,
    isPreview = false,
    previewMeta = null,
}: PublicPageProps) {
    const resolvedSiteSettings =
        siteSettings ?? (isPreview ? null : SITE_SETTINGS_FIXTURE);
    const resolvedPage = page ?? (isPreview ? null : CONTACT_PAGE_FIXTURE);

    if (!resolvedSiteSettings || !resolvedPage) {
        return null;
    }

    const contactSections = resolvedPage.sections.filter(
        (section) => section.type === 'contact',
    );
    const extraSections = resolvedPage.sections.filter(
        (section) => section.type !== 'contact',
    );

    return (
        <PublicLayout
            siteSettings={resolvedSiteSettings}
            pageSubtitle={resolvedPage.page_subtitle}
            isPreview={isPreview}
            previewMeta={previewMeta}
        >
            <Head title={resolvedPage.seo.title}>
                <meta
                    head-key="meta-description"
                    name="description"
                    content={resolvedPage.seo.description}
                />
            </Head>

            <main className="content full-height no-mob-hidden2 gd-contact">
                <SectionRenderer
                    sections={contactSections}
                    siteSettings={resolvedSiteSettings}
                />
            </main>

            {extraSections.length > 0 ? (
                <div className="gd-main-sections fl-wrap">
                    <SectionRenderer
                        sections={extraSections}
                        siteSettings={resolvedSiteSettings}
                    />
                </div>
            ) : null}
        </PublicLayout>
    );
}
