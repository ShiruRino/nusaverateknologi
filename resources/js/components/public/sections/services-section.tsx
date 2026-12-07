import { ServiceIcon } from '@/components/public/public-icon';
import {
    padTwo,
    SectionNumber,
    SectionTitle,
} from '@/components/public/sections/section-chrome';
import type { ServicesData } from '@/types/cms';

interface ServicesSectionProps {
    sectionId: string;
    domId?: string;
    layout: 'grid_3' | 'grid_2';
    data: ServicesData;
    sectionNumber: number;
}

export function ServicesSection({
    sectionId,
    domId = 'services',
    layout,
    data,
    sectionNumber,
}: ServicesSectionProps) {
    const activeItems = data.items.filter((item) => item.is_active);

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
                        layout === 'grid_2' ? 'gd-grid two-col' : 'gd-grid'
                    }
                >
                    {activeItems.map((item, index) => (
                        <div
                            key={item.id}
                            className="gd-card reveal-up"
                            data-reveal-delay={String(index * 70)}
                        >
                            <span className="gd-card-num">
                                {padTwo(index + 1)}.
                            </span>
                            <div className="gd-card-icon">
                                <ServiceIcon icon={item.icon} size={26} />
                            </div>
                            <h4>{item.title}</h4>
                            <p>{item.description}</p>
                        </div>
                    ))}
                </div>
            </div>

            <SectionNumber number={sectionNumber} />
        </section>
    );
}
