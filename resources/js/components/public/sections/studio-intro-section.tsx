import { useMemo } from 'react';
import {
    SectionNumber,
    SectionTitle,
} from '@/components/public/sections/section-chrome';
import { isSafeUrl, sanitizeRestrictedHtml } from '@/lib/public-html';
import type { StudioIntroData } from '@/types/cms';

interface StudioIntroSectionProps {
    sectionId: string;
    domId?: string;
    layout: 'image_left_text_right' | 'text_left_image_right';
    data: StudioIntroData;
    sectionNumber: number;
}

export function StudioIntroSection({
    sectionId,
    domId = 'sec1',
    layout,
    data,
    sectionNumber,
}: StudioIntroSectionProps) {
    const safeHtml = useMemo(
        () => sanitizeRestrictedHtml(data.body_html, 'block'),
        [data.body_html],
    );

    const imageCol = (
        <div className="col-sm-5">
            <div className="dec-img gd-about-legal-img fl-wrap reveal-left">
                {isSafeUrl(data.image_url) ? (
                    <img
                        src={data.image_url}
                        className="respimg"
                        alt={data.image_alt}
                        loading="lazy"
                    />
                ) : null}
            </div>
        </div>
    );

    const textCol = (
        <div className="col-sm-7">
            <div className="main-about fl-wrap gd-about-intro reveal-right">
                <h2>
                    {data.intro_heading}
                    {data.intro_highlight ? (
                        <>
                            <br />
                            <span>{data.intro_highlight}</span>
                        </>
                    ) : null}
                </h2>
                <div
                    className="nv-rich-text"
                    dangerouslySetInnerHTML={{ __html: safeHtml }}
                />
            </div>
        </div>
    );

    return (
        <section className="scroll_sec" id={domId} data-section-id={sectionId}>
            <div className="container">
                <SectionTitle
                    title={data.section_title}
                    titleHighlight={data.section_title_highlight}
                    description={data.section_description}
                />

                <div className="row">
                    {layout === 'text_left_image_right' ? (
                        <>
                            {textCol}
                            {imageCol}
                        </>
                    ) : (
                        <>
                            {imageCol}
                            {textCol}
                        </>
                    )}
                </div>
            </div>

            <SectionNumber number={sectionNumber} />
        </section>
    );
}
