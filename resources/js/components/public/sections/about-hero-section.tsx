import { padTwo } from '@/components/public/sections/section-chrome';
import { isSafeUrl } from '@/lib/public-html';
import type { AboutHeroData } from '@/types/cms';

interface AboutHeroSectionProps {
    sectionId: string;
    layout: 'fixed_right_split' | 'top_banner';
    data: AboutHeroData;
    currentSection: number;
    totalSections: number;
}

export function AboutHeroSection({
    sectionId,
    layout,
    data,
    currentSection,
    totalSections,
}: AboutHeroSectionProps) {
    const titleLines = data.title.split('\n');
    const safeBg = isSafeUrl(data.background_url)
        ? data.background_url
        : undefined;

    return (
        <div
            className={
                layout === 'top_banner'
                    ? 'fixed-column-wrap is-top-banner'
                    : 'fixed-column-wrap'
            }
            data-section-id={sectionId}
        >
            <div className="fixed-column-wrap-content">
                <div className="slideshow-container">
                    <div
                        className="bg about-tech-hero-bg"
                        style={
                            safeBg
                                ? { backgroundImage: `url(${safeBg})` }
                                : undefined
                        }
                        role="img"
                        aria-label={data.background_alt}
                    />
                </div>
                <div className="overlay" aria-hidden="true" />

                <div className="fixed-column-wrap_title first-tile_load">
                    <h2>
                        {titleLines.map((line, index) => (
                            <span key={`${index}-${line}`}>
                                {line}
                                {index < titleLines.length - 1 ? <br /> : null}
                            </span>
                        ))}
                    </h2>
                    <p>{data.subtitle}</p>
                </div>

                <div className="fixed-column-dec" aria-hidden="true" />
                <div className="scroll-notifer" aria-hidden="true">
                    Scroll Down
                </div>

                <div className="section-counter" aria-hidden="true">
                    <div className="sc_current">
                        <span>{padTwo(currentSection)}</span>
                    </div>
                    <div className="sc_total">{padTwo(totalSections)}</div>
                </div>
            </div>
        </div>
    );
}
