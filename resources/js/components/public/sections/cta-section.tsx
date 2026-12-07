import { PublicActionLink } from '@/components/public/public-action-link';
import { SectionNumber } from '@/components/public/sections/section-chrome';
import type { CtaData } from '@/types/cms';

interface CtaSectionProps {
    sectionId: string;
    domId?: string;
    layout: 'banner_left' | 'banner_centered';
    data: CtaData;
    sectionNumber: number;
}

export function CtaSection({
    sectionId,
    domId = 'contact',
    layout,
    data,
    sectionNumber,
}: CtaSectionProps) {
    return (
        <section
            className="gd-section scroll_sec"
            id={domId}
            data-section-id={sectionId}
        >
            <div className="container">
                <div
                    className={
                        layout === 'banner_centered'
                            ? 'gd-cta is-centered reveal-scale'
                            : 'gd-cta reveal-scale'
                    }
                >
                    <h3>{data.heading}</h3>
                    {data.description ? <p>{data.description}</p> : null}
                    <PublicActionLink
                        href={data.button_url}
                        className="btn fl-btn color-bg"
                    >
                        <span>{data.button_label}</span>
                    </PublicActionLink>
                    <div className="clearfix" />
                </div>
            </div>

            <SectionNumber number={sectionNumber} />
        </section>
    );
}
