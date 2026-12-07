import { Head } from '@inertiajs/react';
import { SectionRenderer } from '@/components/public/section-renderer';
import {
    HOME_PAGE_FIXTURE,
    SITE_SETTINGS_FIXTURE,
} from '@/data/public-fixtures';
import PublicLayout from '@/layouts/public-layout';
import type { PublicPageProps } from '@/types/cms';

export default function PublicHome({
    siteSettings,
    page,
    isPreview = false,
}: PublicPageProps) {
    const resolvedSiteSettings = siteSettings ?? SITE_SETTINGS_FIXTURE;
    const resolvedPage = page ?? HOME_PAGE_FIXTURE;

    const heroSections = resolvedPage.sections.filter(
        (section) => section.type === 'hero_carousel',
    );
    const bodySections = resolvedPage.sections.filter(
        (section) => section.type !== 'hero_carousel',
    );

    return (
        <PublicLayout
            siteSettings={resolvedSiteSettings}
            pageSubtitle={resolvedPage.page_subtitle}
            isPreview={isPreview}
        >
            <Head title={resolvedPage.seo.title}>
                <meta
                    head-key="meta-description"
                    name="description"
                    content={resolvedPage.seo.description}
                />
            </Head>

            <main className="content gd-home">
                <SectionRenderer
                    sections={heroSections}
                    siteSettings={resolvedSiteSettings}
                />

                <div className="gd-main-sections fl-wrap">
                    <SectionRenderer
                        sections={bodySections}
                        siteSettings={resolvedSiteSettings}
                    />
                </div>
            </main>
        </PublicLayout>
    );
}
