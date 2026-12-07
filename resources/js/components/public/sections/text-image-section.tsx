import { useMemo } from 'react';
import { PublicActionLink } from '@/components/public/public-action-link';
import {
    SectionNumber,
    SectionTitle,
} from '@/components/public/sections/section-chrome';
import { isSafeUrl, sanitizeRestrictedHtml } from '@/lib/public-html';
import type { TextImageData } from '@/types/cms';

interface TextImageSectionProps {
    sectionId: string;
    domId?: string;
    layout: 'image_left' | 'image_right' | 'text_only';
    data: TextImageData;
    sectionNumber: number;
}

export function TextImageSection({
    sectionId,
    domId,
    layout,
    data,
    sectionNumber,
}: TextImageSectionProps) {
    const safeHtml = useMemo(
        () => sanitizeRestrictedHtml(data.body_html, 'block'),
        [data.body_html],
    );

    const hasImage =
        layout !== 'text_only' &&
        Boolean(data.media_url) &&
        isSafeUrl(data.media_url);

    const imageColumn = hasImage ? (
        <div className="col-sm-5">
            <div className="dec-img fl-wrap reveal-left">
                <img
                    src={data.media_url ?? ''}
                    alt={data.media_alt || data.heading}
                    className="respimg"
                    loading="lazy"
                />
            </div>
        </div>
    ) : null;

    const textColumn = (
        <div className={hasImage ? 'col-sm-7' : 'fl-wrap'}>
            <div className="main-about fl-wrap reveal-right">
                <div
                    className="nv-rich-text"
                    dangerouslySetInnerHTML={{ __html: safeHtml }}
                />

                {data.cta && isSafeUrl(data.cta.url) ? (
                    <PublicActionLink
                        href={data.cta.url}
                        className="btn fl-btn color-bg"
                    >
                        <span>{data.cta.label}</span>
                    </PublicActionLink>
                ) : null}
            </div>
        </div>
    );

    return (
        <section
            className="gd-section scroll_sec"
            id={domId}
            data-section-id={sectionId}
        >
            <div className="container">
                <SectionTitle
                    title={data.heading}
                    titleHighlight={data.heading_highlight}
                />

                <div className="row">
                    {layout === 'image_right' ? (
                        <>
                            {textColumn}
                            {imageColumn}
                        </>
                    ) : (
                        <>
                            {imageColumn}
                            {textColumn}
                        </>
                    )}
                </div>
            </div>

            <SectionNumber number={sectionNumber} />
        </section>
    );
}
