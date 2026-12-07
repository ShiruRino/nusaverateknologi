import { useMemo } from 'react';
import { MissionIcon, VisionIcon } from '@/components/public/public-icon';
import {
    SectionNumber,
    SectionTitle,
} from '@/components/public/sections/section-chrome';
import { sanitizeRestrictedHtml } from '@/lib/public-html';
import type { VisionMissionData } from '@/types/cms';

interface VisionMissionSectionProps {
    sectionId: string;
    domId?: string;
    layout: 'two_col_equal' | 'stacked';
    data: VisionMissionData;
    sectionNumber: number;
}

export function VisionMissionSection({
    sectionId,
    domId = 'sec2',
    layout,
    data,
    sectionNumber,
}: VisionMissionSectionProps) {
    const activeMissionItems = useMemo(
        () =>
            data.mission_items
                .filter((item) => item.is_active)
                .map((item) => ({
                    ...item,
                    safeHtml: sanitizeRestrictedHtml(item.text_html, 'inline'),
                })),
        [data.mission_items],
    );

    return (
        <section className="scroll_sec" id={domId} data-section-id={sectionId}>
            <div className="container">
                <SectionTitle
                    title={data.title}
                    titleHighlight={data.title_highlight}
                    description={data.description}
                />

                <div
                    className={
                        layout === 'stacked'
                            ? 'process-wrap fl-wrap gd-vision-mission-wrap is-stacked'
                            : 'process-wrap fl-wrap gd-vision-mission-wrap'
                    }
                >
                    <div className="row">
                        <div className="col-sm-6">
                            <div className="process-details gd-vm-card reveal-up">
                                <span className="pd-icon">
                                    <VisionIcon
                                        icon={data.vision_icon}
                                        size={28}
                                    />
                                </span>
                                <h4>{data.vision_title}</h4>
                                <div className="clearfix" />

                                <ul className="gd-mission-list">
                                    <li>{data.vision_text}</li>
                                </ul>

                                <span className="process-numder">01.</span>
                            </div>
                        </div>

                        <div className="col-sm-6">
                            <div
                                className="process-details gd-vm-card reveal-up"
                                data-reveal-delay="90"
                            >
                                <span className="pd-icon">
                                    <MissionIcon
                                        icon={data.mission_icon}
                                        size={28}
                                    />
                                </span>
                                <h4>{data.mission_title}</h4>
                                <div className="clearfix" />

                                <ul className="gd-mission-list">
                                    {activeMissionItems.map((item) => (
                                        <li
                                            key={item.id}
                                            dangerouslySetInnerHTML={{
                                                __html: item.safeHtml,
                                            }}
                                        />
                                    ))}
                                </ul>

                                <span className="process-numder">02.</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <SectionNumber number={sectionNumber} />
        </section>
    );
}
