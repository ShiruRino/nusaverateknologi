import { Head } from '@inertiajs/react';
import { SectionRenderer } from '@/components/public/section-renderer';
import PublicLayout from '@/layouts/public-layout';
import type { PublicPageProps } from '@/types/cms';

export default function PublicHome({
    siteSettings,
    page,
    isPreview = false,
    previewMeta = null,
}: PublicPageProps) {
    if (!siteSettings || !page) {
        return null;
    }

    const heroSections = page.sections.filter(
        (section) => section.type === 'hero_carousel',
    );
    const bodySections = page.sections.filter(
        (section) => section.type !== 'hero_carousel',
    );

    return (
        <PublicLayout
            siteSettings={siteSettings}
            pageSubtitle={page.page_subtitle}
            isPreview={isPreview}
            previewMeta={previewMeta}
        >
            <Head title={page.seo.title}>
                <meta
                    head-key="meta-description"
                    name="description"
                    content={page.seo.description}
                />
            </Head>

            <main className="content gd-home">
                <SectionRenderer
                    sections={heroSections}
                    siteSettings={siteSettings}
                />

                <div className="gd-main-sections fl-wrap">
                    <SectionRenderer
                        sections={bodySections}
                        siteSettings={siteSettings}
                    />
                </div>
            </main>
        </PublicLayout>
    );
}
