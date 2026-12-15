import { Head } from '@inertiajs/react';
import { SectionRenderer } from '@/components/public/section-renderer';
import PublicLayout from '@/layouts/public-layout';
import type { PublicPageProps } from '@/types/cms';

export default function PublicContact({
    siteSettings,
    page,
    isPreview = false,
    previewMeta = null,
}: PublicPageProps) {
    if (!siteSettings || !page) {
        return null;
    }

    const contactSections = page.sections.filter(
        (section) => section.type === 'contact',
    );
    const extraSections = page.sections.filter(
        (section) => section.type !== 'contact',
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

            <main className="content full-height no-mob-hidden2 gd-contact">
                <SectionRenderer
                    sections={contactSections}
                    siteSettings={siteSettings}
                />
            </main>

            {extraSections.length > 0 ? (
                <div className="gd-main-sections fl-wrap">
                    <SectionRenderer
                        sections={extraSections}
                        siteSettings={siteSettings}
                    />
                </div>
            ) : null}
        </PublicLayout>
    );
}
