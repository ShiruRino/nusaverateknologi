import { PublicActionLink } from '@/components/public/public-action-link';
import {
    SectionNumber,
    SectionTitle,
} from '@/components/public/sections/section-chrome';
import { isSafeUrl } from '@/lib/public-html';
import type { ClientsData } from '@/types/cms';

interface ClientsSectionProps {
    sectionId: string;
    domId?: string;
    layout: 'logo_grid_4' | 'logo_grid_3';
    data: ClientsData;
    sectionNumber: number;
}

export function ClientsSection({
    sectionId,
    domId = 'clients',
    layout,
    data,
    sectionNumber,
}: ClientsSectionProps) {
    const activeItems = data.items.filter(
        (item) => item.is_active && isSafeUrl(item.logo_url),
    );

    if (activeItems.length === 0) {
        return null;
    }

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
                        layout === 'logo_grid_3'
                            ? 'gd-client-grid three-col'
                            : 'gd-client-grid'
                    }
                >
                    {activeItems.map((item, index) =>
                        item.url && isSafeUrl(item.url) ? (
                            <PublicActionLink
                                key={item.id}
                                href={item.url}
                                className="gd-client-card reveal-scale"
                                ariaLabel={item.name}
                            >
                                <img
                                    src={item.logo_url}
                                    alt={item.logo_alt || item.name}
                                    loading="lazy"
                                />
                            </PublicActionLink>
                        ) : (
                            <div
                                key={item.id}
                                className="gd-client-card reveal-scale"
                                data-reveal-delay={String(index * 60)}
                            >
                                <img
                                    src={item.logo_url}
                                    alt={item.logo_alt || item.name}
                                    loading="lazy"
                                />
                            </div>
                        ),
                    )}
                </div>
            </div>

            <SectionNumber number={sectionNumber} />
        </section>
    );
}
