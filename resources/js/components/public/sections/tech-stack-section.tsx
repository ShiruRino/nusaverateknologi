import {
    SectionNumber,
    SectionTitle,
} from '@/components/public/sections/section-chrome';
import { isSafeUrl } from '@/lib/public-html';
import type { TechStackData } from '@/types/cms';

interface TechStackSectionProps {
    sectionId: string;
    domId?: string;
    layout: 'chip_wrap' | 'grid_compact';
    data: TechStackData;
    sectionNumber: number;
}

export function TechStackSection({
    sectionId,
    domId = 'tech-stack',
    layout,
    data,
    sectionNumber,
}: TechStackSectionProps) {
    const activeItems = data.items.filter(
        (item) => item.is_active && isSafeUrl(item.icon_url),
    );

    return (
        <section
            className="gd-section scroll_sec"
            id={domId}
            data-section-id={sectionId}
        >
            <div className="container">
                <SectionTitle
                    title={data.title}
                    titleHighlight={data.title_highlight}
                    description={data.description}
                />

                <div
                    className={
                        layout === 'grid_compact'
                            ? 'gd-chip-list is-grid'
                            : 'gd-chip-list'
                    }
                >
                    {activeItems.map((item, index) => (
                        <span
                            key={item.id}
                            className="gd-chip reveal-scale"
                            data-reveal-delay={String(
                                Math.min(index * 30, 360),
                            )}
                            title={item.name}
                        >
                            <img
                                src={item.icon_url}
                                alt={item.icon_alt || item.name}
                                title={item.name}
                                loading="lazy"
                            />
                        </span>
                    ))}
                </div>
            </div>

            <SectionNumber number={sectionNumber} />
        </section>
    );
}
