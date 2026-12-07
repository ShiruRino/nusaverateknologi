import { Fragment } from 'react';
import { AboutHeroSection } from '@/components/public/sections/about-hero-section';
import { AdvantagesSection } from '@/components/public/sections/advantages-section';
import { ClientsSection } from '@/components/public/sections/clients-section';
import { CompanyValuesSection } from '@/components/public/sections/company-values-section';
import { ContactSection } from '@/components/public/sections/contact-section';
import { CtaSection } from '@/components/public/sections/cta-section';
import { HeroCarouselSection } from '@/components/public/sections/hero-carousel-section';
import { PortfolioProductsSection } from '@/components/public/sections/portfolio-products-section';
import { ServicesSection } from '@/components/public/sections/services-section';
import { StudioIntroSection } from '@/components/public/sections/studio-intro-section';
import { TechStackSection } from '@/components/public/sections/tech-stack-section';
import { TextImageSection } from '@/components/public/sections/text-image-section';
import { VisionMissionSection } from '@/components/public/sections/vision-mission-section';
import { WorkProcessSection } from '@/components/public/sections/work-process-section';
import { isSafeUrl } from '@/lib/public-html';
import type { SectionEnvelope, SiteSettingsData } from '@/types/cms';

export function isRenderableSection(section: SectionEnvelope): boolean {
    if (!section.is_visible) {
        return false;
    }

    if (section.type === 'clients') {
        return section.data.items.some(
            (item) => item.is_active && isSafeUrl(item.logo_url),
        );
    }

    if (section.type === 'hero_carousel') {
        return section.data.slides.some((slide) => slide.is_active);
    }

    return true;
}

export function getSectionNavLabel(section: SectionEnvelope): string {
    switch (section.type) {
        case 'studio_intro':
            return 'Studio';
        case 'vision_mission':
            return 'Vision';
        case 'company_values':
            return 'Suportif';
        case 'services':
            return section.data.title;
        case 'work_process':
            return section.data.title;
        case 'tech_stack':
            return section.data.title;
        case 'portfolio_products':
            return section.data.title;
        case 'clients':
            return section.data.title;
        case 'advantages':
            return section.data.title;
        case 'cta':
            return 'Contact';
        case 'text_image':
            return section.data.heading;
        default:
            return 'Section';
    }
}

function getDefaultDomId(section: SectionEnvelope, number: number): string {
    switch (section.type) {
        case 'services':
            return 'services';
        case 'work_process':
            return 'process';
        case 'clients':
            return 'clients';
        case 'tech_stack':
            return 'tech-stack';
        case 'portfolio_products':
            return 'case-studies';
        case 'advantages':
            return 'benefits';
        case 'cta':
            return 'contact';
        case 'studio_intro':
            return 'sec1';
        case 'vision_mission':
            return 'sec2';
        case 'company_values':
            return 'sec3';
        default:
            return `section-${number}`;
    }
}

interface SectionRendererProps {
    sections: SectionEnvelope[];
    siteSettings: SiteSettingsData;
    domIdMode?: 'default' | 'sequential';
    showSeparators?: boolean;
    aboutCurrentSection?: number;
    aboutTotalSections?: number;
}

export function SectionRenderer({
    sections,
    siteSettings,
    domIdMode = 'default',
    showSeparators = false,
    aboutCurrentSection = 1,
    aboutTotalSections = 1,
}: SectionRendererProps) {
    const visibleSections = sections.filter(isRenderableSection);
    let runningNumber = 0;

    return (
        <>
            {visibleSections.map((section, index) => {
                const isHeroOrContact =
                    section.type === 'hero_carousel' ||
                    section.type === 'about_hero' ||
                    section.type === 'contact';

                if (!isHeroOrContact) {
                    runningNumber += 1;
                }

                const sectionNumber = runningNumber;
                const domId =
                    domIdMode === 'sequential'
                        ? `sec${sectionNumber}`
                        : getDefaultDomId(section, sectionNumber);

                const shouldRenderSeparator =
                    showSeparators &&
                    !isHeroOrContact &&
                    index < visibleSections.length - 1;

                let rendered: React.ReactNode = null;

                switch (section.type) {
                    case 'hero_carousel':
                        rendered = (
                            <HeroCarouselSection
                                sectionId={section.id}
                                layout={section.layout}
                                data={section.data}
                            />
                        );
                        break;
                    case 'services':
                        rendered = (
                            <ServicesSection
                                sectionId={section.id}
                                domId={domId}
                                layout={section.layout}
                                data={section.data}
                                sectionNumber={sectionNumber}
                            />
                        );
                        break;
                    case 'work_process':
                        rendered = (
                            <WorkProcessSection
                                sectionId={section.id}
                                domId={domId}
                                layout={section.layout}
                                data={section.data}
                                sectionNumber={sectionNumber}
                            />
                        );
                        break;
                    case 'tech_stack':
                        rendered = (
                            <TechStackSection
                                sectionId={section.id}
                                domId={domId}
                                layout={section.layout}
                                data={section.data}
                                sectionNumber={sectionNumber}
                            />
                        );
                        break;
                    case 'portfolio_products':
                        rendered = (
                            <PortfolioProductsSection
                                sectionId={section.id}
                                domId={domId}
                                layout={section.layout}
                                data={section.data}
                                sectionNumber={sectionNumber}
                            />
                        );
                        break;
                    case 'clients':
                        rendered = (
                            <ClientsSection
                                sectionId={section.id}
                                domId={domId}
                                layout={section.layout}
                                data={section.data}
                                sectionNumber={sectionNumber}
                            />
                        );
                        break;
                    case 'advantages':
                        rendered = (
                            <AdvantagesSection
                                sectionId={section.id}
                                domId={domId}
                                layout={section.layout}
                                data={section.data}
                                sectionNumber={sectionNumber}
                            />
                        );
                        break;
                    case 'cta':
                        rendered = (
                            <CtaSection
                                sectionId={section.id}
                                domId={domId}
                                layout={section.layout}
                                data={section.data}
                                sectionNumber={sectionNumber}
                            />
                        );
                        break;
                    case 'about_hero':
                        rendered = (
                            <AboutHeroSection
                                sectionId={section.id}
                                layout={section.layout}
                                data={section.data}
                                currentSection={aboutCurrentSection}
                                totalSections={aboutTotalSections}
                            />
                        );
                        break;
                    case 'studio_intro':
                        rendered = (
                            <StudioIntroSection
                                sectionId={section.id}
                                domId={domId}
                                layout={section.layout}
                                data={section.data}
                                sectionNumber={sectionNumber}
                            />
                        );
                        break;
                    case 'vision_mission':
                        rendered = (
                            <VisionMissionSection
                                sectionId={section.id}
                                domId={domId}
                                layout={section.layout}
                                data={section.data}
                                sectionNumber={sectionNumber}
                            />
                        );
                        break;
                    case 'company_values':
                        rendered = (
                            <CompanyValuesSection
                                sectionId={section.id}
                                domId={domId}
                                layout={section.layout}
                                data={section.data}
                                sectionNumber={sectionNumber}
                            />
                        );
                        break;
                    case 'contact':
                        rendered = (
                            <ContactSection
                                sectionId={section.id}
                                layout={section.layout}
                                data={section.data}
                                siteSettings={siteSettings}
                            />
                        );
                        break;
                    case 'text_image':
                        rendered = (
                            <TextImageSection
                                sectionId={section.id}
                                domId={domId}
                                layout={section.layout}
                                data={section.data}
                                sectionNumber={sectionNumber}
                            />
                        );
                        break;
                }

                return (
                    <Fragment key={section.id}>
                        {rendered}
                        {shouldRenderSeparator ? (
                            <div
                                className="section-separator fl-wrap"
                                aria-hidden="true"
                            >
                                <span />
                            </div>
                        ) : null}
                    </Fragment>
                );
            })}
        </>
    );
}
