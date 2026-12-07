import {
    SectionNumber,
    SectionTitle,
} from '@/components/public/sections/section-chrome';
import { isSafeUrl } from '@/lib/public-html';
import type { CompanyValuesData } from '@/types/cms';

interface CompanyValuesSectionProps {
    sectionId: string;
    domId?: string;
    layout: 'list_left_photos_right' | 'list_only';
    data: CompanyValuesData;
    sectionNumber: number;
}

export function CompanyValuesSection({
    sectionId,
    domId = 'sec3',
    layout,
    data,
    sectionNumber,
}: CompanyValuesSectionProps) {
    const activeItems = data.items.filter((item) => item.is_active);
    const activePhotos = data.photos.filter(
        (photo) => photo.is_active && isSafeUrl(photo.url),
    );
    const showPhotos =
        layout === 'list_left_photos_right' && activePhotos.length > 0;

    return (
        <section
            className="scroll_sec gd-suportif-section"
            id={domId}
            data-section-id={sectionId}
        >
            <div className="container">
                <SectionTitle
                    title={data.title}
                    titleHighlight={data.title_highlight}
                    description={data.description}
                />

                <div className="row gd-suportif-row">
                    <div className={showPhotos ? 'col-sm-7' : 'fl-wrap'}>
                        <div className="gd-suportif-card reveal-left">
                            <ul className="gd-suportif-list">
                                {activeItems.map((item) => (
                                    <li key={item.id}>
                                        <strong>{item.label}</strong>{' '}
                                        <span>{item.description}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    {showPhotos ? (
                        <div className="col-sm-5">
                            <div className="gd-suportif-images">
                                {activePhotos.map((photo, index) => (
                                    <div
                                        key={photo.id}
                                        className="gd-suportif-photo reveal-scale"
                                        data-reveal-delay={String(index * 80)}
                                    >
                                        <img
                                            src={photo.url}
                                            alt={photo.alt}
                                            loading="lazy"
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>

            <SectionNumber number={sectionNumber} />
        </section>
    );
}
