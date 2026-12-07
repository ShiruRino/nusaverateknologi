export function padTwo(num: number): string {
    return String(num).padStart(2, '0');
}

interface SectionTitleProps {
    title: string;
    titleHighlight?: string | null;
    description?: string | null;
    subheading?: string | null;
}

export function SectionTitle({
    title,
    titleHighlight,
    description,
    subheading,
}: SectionTitleProps) {
    return (
        <div className="section-title">
            <h3 className="reveal-up" data-reveal-delay="0">
                {title}
                {titleHighlight ? (
                    <>
                        {' '}
                        <span>{titleHighlight}</span>
                    </>
                ) : null}
            </h3>
            {description ? (
                <p className="reveal-up" data-reveal-delay="90">
                    {description}
                </p>
            ) : null}
            {subheading ? (
                <h3 className="no-reveal">
                    <span>{subheading}</span>
                </h3>
            ) : null}
        </div>
    );
}

export function SectionNumber({ number }: { number: number }) {
    const padded = padTwo(number);

    return (
        <div className="section-number" aria-hidden="true">
            <span>{padded.slice(0, 1)}</span>
            {padded.slice(1)}.
        </div>
    );
}
