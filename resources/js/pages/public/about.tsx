import { Head } from '@inertiajs/react';
import { ArrowUpDown, ChevronUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
    getSectionNavLabel,
    isRenderableSection,
    SectionRenderer,
} from '@/components/public/section-renderer';
import { padTwo } from '@/components/public/sections/section-chrome';
import {
    ABOUT_PAGE_FIXTURE,
    SITE_SETTINGS_FIXTURE,
} from '@/data/public-fixtures';
import PublicLayout from '@/layouts/public-layout';
import { smoothScrollTo } from '@/lib/public-motion';
import type { PublicPageProps } from '@/types/cms';

export default function PublicAbout({
    siteSettings,
    page,
    isPreview = false,
    previewMeta = null,
}: PublicPageProps) {
    const resolvedSiteSettings =
        siteSettings ?? (isPreview ? null : SITE_SETTINGS_FIXTURE);
    const resolvedPage = page ?? (isPreview ? null : ABOUT_PAGE_FIXTURE);

    const heroSections = (resolvedPage?.sections ?? []).filter(
        (section) =>
            section.type === 'about_hero' || section.type === 'hero_carousel',
    );
    const contentSections = (resolvedPage?.sections ?? []).filter(
        (section) =>
            section.type !== 'about_hero' &&
            section.type !== 'hero_carousel' &&
            isRenderableSection(section),
    );
    const isTopBannerHero = heroSections.some(
        (section) =>
            section.type === 'about_hero' && section.layout === 'top_banner',
    );

    const totalContentSections = Math.max(1, contentSections.length);
    const [activeSectionNumber, setActiveSectionNumber] = useState(1);
    const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

    const progressCircleRef = useRef<SVGCircleElement>(null);
    const columnWrapRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const updateScrollProgress = () => {
            const circle = progressCircleRef.current;
            if (!circle) {
                return;
            }

            const docHeight =
                document.documentElement.scrollHeight - window.innerHeight;
            const percent =
                docHeight > 0
                    ? Math.min(
                          100,
                          Math.max(0, (window.scrollY / docHeight) * 100),
                      )
                    : 0;
            circle.style.strokeDashoffset = String(100 - percent);
        };

        updateScrollProgress();
        window.addEventListener('scroll', updateScrollProgress, {
            passive: true,
        });
        window.addEventListener('resize', updateScrollProgress);

        return () => {
            window.removeEventListener('scroll', updateScrollProgress);
            window.removeEventListener('resize', updateScrollProgress);
        };
    }, []);

    useEffect(() => {
        const columnWrap = columnWrapRef.current;
        if (!columnWrap || typeof IntersectionObserver === 'undefined') {
            return;
        }

        const sectionElements = Array.from(
            columnWrap.querySelectorAll<HTMLElement>('section.scroll_sec'),
        );

        if (sectionElements.length === 0) {
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) {
                        continue;
                    }
                    const index = sectionElements.indexOf(
                        entry.target as HTMLElement,
                    );
                    if (index !== -1) {
                        setActiveSectionNumber(index + 1);
                    }
                }
            },
            {
                rootMargin: '-30% 0px -45% 0px',
                threshold: 0.05,
            },
        );

        for (const sectionEl of sectionElements) {
            observer.observe(sectionEl);
        }

        return () => {
            observer.disconnect();
        };
    }, [contentSections.length]);

    const scrollToSection = (index: number) => {
        const target = document.getElementById(`sec${index}`);
        setIsMobileNavOpen(false);
        setActiveSectionNumber(index);

        if (!target) {
            return;
        }

        const targetTop =
            target.getBoundingClientRect().top + window.scrollY - 80;

        smoothScrollTo(targetTop, 1200);
    };

    const scrollToTop = () => {
        smoothScrollTo(0, 1600);
    };

    if (!resolvedSiteSettings || !resolvedPage) {
        return null;
    }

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

            <main
                className={
                    isTopBannerHero
                        ? 'content gd-about is-top-banner-layout'
                        : 'content gd-about'
                }
            >
                {contentSections.length > 0 ? (
                    <div className="page-scroll-nav">
                        <nav
                            className="scroll-init page-scroll-nav_wrap"
                            aria-label="About sections navigation"
                        >
                            <ul
                                className={
                                    isMobileNavOpen
                                        ? 'no-list-style init_hidden_filter is-open'
                                        : 'no-list-style init_hidden_filter'
                                }
                            >
                                {contentSections.map((section, index) => {
                                    const sectionIndex = index + 1;
                                    const isActive =
                                        activeSectionNumber === sectionIndex;

                                    return (
                                        <li key={section.id}>
                                            <a
                                                className={
                                                    isActive
                                                        ? 'scroll-link fbgs act-sec'
                                                        : 'scroll-link fbgs'
                                                }
                                                href={`#sec${sectionIndex}`}
                                                data-bgtext={padTwo(
                                                    sectionIndex,
                                                )}
                                                onClick={(event) => {
                                                    event.preventDefault();
                                                    scrollToSection(
                                                        sectionIndex,
                                                    );
                                                }}
                                            >
                                                <span>
                                                    {getSectionNavLabel(
                                                        section,
                                                    )}
                                                </span>
                                            </a>
                                        </li>
                                    );
                                })}
                            </ul>

                            <button
                                type="button"
                                className="psn_button act-filter"
                                aria-expanded={isMobileNavOpen}
                                onClick={() =>
                                    setIsMobileNavOpen((prev) => !prev)
                                }
                            >
                                <ArrowUpDown size={13} aria-hidden="true" />{' '}
                                Sections
                            </button>
                        </nav>
                    </div>
                ) : null}

                <div className="hero-section-dec color-bg" aria-hidden="true">
                    <div className="progress-indicator">
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="-1 -1 34 34"
                        >
                            <circle
                                cx="16"
                                cy="16"
                                r="15.9155"
                                className="progress-bar__background"
                            />
                            <circle
                                ref={progressCircleRef}
                                cx="16"
                                cy="16"
                                r="15.9155"
                                className="progress-bar__progress js-progress-bar"
                            />
                        </svg>
                    </div>
                </div>

                <SectionRenderer
                    sections={heroSections}
                    siteSettings={resolvedSiteSettings}
                    aboutCurrentSection={activeSectionNumber}
                    aboutTotalSections={totalContentSections}
                />

                <div className="column-wrap" ref={columnWrapRef}>
                    <div className="column-wrap-container fl-wrap">
                        <SectionRenderer
                            sections={contentSections}
                            siteSettings={resolvedSiteSettings}
                            domIdMode="sequential"
                            showSeparators
                        />
                    </div>
                </div>

                <button
                    type="button"
                    className="to-top-btn"
                    onClick={scrollToTop}
                    aria-label="Scroll back to top"
                >
                    <ChevronUp size={18} aria-hidden="true" />
                </button>
            </main>
        </PublicLayout>
    );
}
