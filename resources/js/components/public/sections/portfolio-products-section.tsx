import { ArrowUpRight } from 'lucide-react';
import { PublicActionLink } from '@/components/public/public-action-link';
import {
    SectionNumber,
    SectionTitle,
} from '@/components/public/sections/section-chrome';
import { isSafeUrl } from '@/lib/public-html';
import type { PortfolioProductsData } from '@/types/cms';

interface PortfolioProductsSectionProps {
    sectionId: string;
    domId?: string;
    layout: 'two_col_cards' | 'three_col_cards';
    data: PortfolioProductsData;
    sectionNumber: number;
}

export function PortfolioProductsSection({
    sectionId,
    domId = 'case-studies',
    layout,
    data,
    sectionNumber,
}: PortfolioProductsSectionProps) {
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
                    subheading={data.subheading}
                />

                <div
                    className={
                        layout === 'three_col_cards'
                            ? 'gd-grid'
                            : 'gd-grid two-col'
                    }
                >
                    {activeItems.map((item, index) => (
                        <article
                            key={item.id}
                            className="gd-card gd-case-card reveal-up"
                            data-reveal-delay={String(index * 70)}
                        >
                            {item.thumbnail_url &&
                            isSafeUrl(item.thumbnail_url) ? (
                                <div className="gd-case-thumb">
                                    <img
                                        src={item.thumbnail_url}
                                        alt={item.thumbnail_alt || item.title}
                                        loading="lazy"
                                    />
                                </div>
                            ) : null}

                            <div className="gd-case-meta">{item.category}</div>
                            <h4>{item.title}</h4>
                            <p>{item.description}</p>

                            {item.url && isSafeUrl(item.url) ? (
                                <PublicActionLink
                                    href={item.url}
                                    className="gd-case-link"
                                    ariaLabel={`View ${item.title}`}
                                >
                                    <span>View Project</span>
                                    <ArrowUpRight
                                        size={14}
                                        aria-hidden="true"
                                    />
                                </PublicActionLink>
                            ) : null}
                        </article>
                    ))}
                </div>
            </div>

            <SectionNumber number={sectionNumber} />
        </section>
    );
}
