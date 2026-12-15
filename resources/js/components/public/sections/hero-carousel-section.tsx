import {
    ArrowDown,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Pause,
    Play,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { PublicActionLink } from '@/components/public/public-action-link';
import { padTwo } from '@/components/public/sections/section-chrome';
import { isSafeUrl } from '@/lib/public-html';
import { prefersReducedMotion } from '@/lib/public-motion';
import type { HeroCarouselData } from '@/types/cms';

interface HeroCarouselSectionProps {
    sectionId: string;
    layout: 'legacy_split' | 'centered_banner';
    data: HeroCarouselData;
}

type CounterPhase = 'idle' | 'exit' | 'enter';

export function HeroCarouselSection({
    sectionId,
    layout,
    data,
}: HeroCarouselSectionProps) {
    const activeSlides = data.slides.filter((slide) => slide.is_active);
    const slideCount = activeSlides.length;

    const [activeIndex, setActiveIndex] = useState(0);
    const [displayedCounter, setDisplayedCounter] = useState(1);
    const [counterPhase, setCounterPhase] = useState<CounterPhase>('idle');
    const [hasChangedSlide, setHasChangedSlide] = useState(false);
    const autoplayDisabled = data.autoplay_ms === 0;
    const [isPlaying, setIsPlaying] = useState(
        () => !autoplayDisabled && !prefersReducedMotion(),
    );

    const progressRef = useRef<HTMLDivElement>(null);
    const circleDecRef = useRef<HTMLDivElement>(null);
    const prevIndexRef = useRef(0);
    const pointerStartXRef = useRef<number | null>(null);

    const currentIndex = slideCount > 0 ? activeIndex % slideCount : 0;
    const intervalMs = Math.max(2500, data.autoplay_ms || 4500);

    const goNext = useCallback(() => {
        if (slideCount <= 1) {
            return;
        }
        setHasChangedSlide(true);
        setActiveIndex((prev) => (prev + 1) % slideCount);
    }, [slideCount]);

    const goPrev = useCallback(() => {
        if (slideCount <= 1) {
            return;
        }
        setHasChangedSlide(true);
        setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
    }, [slideCount]);

    const goToSlide = useCallback(
        (index: number) => {
            if (slideCount <= 1 || index === currentIndex) {
                return;
            }
            setHasChangedSlide(true);
            setActiveIndex(index);
        },
        [slideCount, currentIndex],
    );

    const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (slideCount <= 1) {
            return;
        }
        pointerStartXRef.current = event.clientX;
    };

    const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (slideCount <= 1 || pointerStartXRef.current === null) {
            return;
        }

        const deltaX = event.clientX - pointerStartXRef.current;
        pointerStartXRef.current = null;

        if (Math.abs(deltaX) >= 48) {
            if (deltaX < 0) {
                goNext();
            } else {
                goPrev();
            }
        }
    };

    useEffect(() => {
        if (!isPlaying || autoplayDisabled || slideCount <= 1) {
            return;
        }

        const timer = window.setInterval(() => {
            setHasChangedSlide(true);
            setActiveIndex((prev) => (prev + 1) % slideCount);
        }, intervalMs);

        return () => {
            window.clearInterval(timer);
        };
    }, [isPlaying, autoplayDisabled, slideCount, intervalMs, currentIndex]);

    useEffect(() => {
        const progressEl = progressRef.current;
        const reducedMotion = prefersReducedMotion();

        if (!progressEl) {
            return;
        }

        progressEl.classList.remove('act-slider');
        void progressEl.offsetWidth;
        if (
            isPlaying &&
            !autoplayDisabled &&
            slideCount > 1 &&
            !reducedMotion
        ) {
            progressEl.classList.add('act-slider');
        }
    }, [currentIndex, isPlaying, autoplayDisabled, slideCount]);

    useEffect(() => {
        if (prevIndexRef.current === currentIndex) {
            return undefined;
        }
        prevIndexRef.current = currentIndex;

        if (prefersReducedMotion()) {
            return undefined;
        }

        const decEl = circleDecRef.current;
        const timers: number[] = [];

        if (decEl) {
            decEl.classList.add('start_anim');
            timers.push(
                window.setTimeout(() => {
                    decEl.classList.remove('start_anim');
                }, 1100),
            );
        }

        timers.push(
            window.setTimeout(() => {
                setCounterPhase('exit');
            }, 0),
        );
        timers.push(
            window.setTimeout(() => {
                setDisplayedCounter(currentIndex + 1);
                setCounterPhase('enter');
            }, 200),
        );
        timers.push(
            window.setTimeout(() => {
                setCounterPhase('idle');
            }, 300),
        );

        return () => {
            for (const timer of timers) {
                window.clearTimeout(timer);
            }
        };
    }, [currentIndex]);

    if (slideCount === 0) {
        return null;
    }

    const currentSlide = activeSlides[currentIndex];
    const progressStyle = {
        '--hero-progress-duration': `${Math.max(2000, intervalMs - 200)}ms`,
    } as CSSProperties;
    const shownCounter = prefersReducedMotion()
        ? currentIndex + 1
        : displayedCounter;

    return (
        <div
            className="hero-conatiner gd-home-hero fl-wrap"
            data-section-id={sectionId}
            aria-roledescription="carousel"
            aria-label="Nusavera highlights"
        >
            <div className="hero-wrapper fl-wrap">
                <div
                    className="hero-slider-wrap_halftwo hidden-item"
                    role="region"
                    aria-live="polite"
                    data-cursor-slider={slideCount > 1 ? 'true' : undefined}
                    onPointerDown={handlePointerDown}
                    onPointerUp={handlePointerUp}
                >
                    <div
                        className="nv-hero-slides-track"
                        style={{
                            transform: `translate3d(-${currentIndex * 100}%, 0, 0)`,
                        }}
                    >
                        {activeSlides.map((slide, index) => {
                            const safeBg = isSafeUrl(slide.background_url)
                                ? slide.background_url
                                : undefined;
                            const slideDelta = index - currentIndex;
                            const parallaxOffset =
                                slideDelta === 0
                                    ? 0
                                    : slideDelta > 0
                                      ? -18
                                      : 18;

                            return (
                                <div
                                    key={slide.id}
                                    className={
                                        index === currentIndex
                                            ? 'nv-hero-slide-item is-active'
                                            : 'nv-hero-slide-item'
                                    }
                                    aria-hidden={index !== currentIndex}
                                >
                                    <div
                                        className="bg nv-hero-slide-bg"
                                        style={{
                                            ...(safeBg
                                                ? {
                                                      backgroundImage: `url(${safeBg})`,
                                                  }
                                                : {}),
                                            transform: `translate3d(${parallaxOffset}%, 0, 0) scale(1.06)`,
                                        }}
                                        role="img"
                                        aria-label={slide.background_alt}
                                    />
                                    <div
                                        className="overlay"
                                        aria-hidden="true"
                                    />
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="hc_dec" ref={circleDecRef} aria-hidden="true" />
                <div className="hero-corner-dec" aria-hidden="true" />
                <div className="hero-corner-dec2" aria-hidden="true" />

                <div
                    className={
                        layout === 'centered_banner'
                            ? 'gd-static-hero is-centered'
                            : 'gd-static-hero'
                    }
                >
                    <div
                        key={currentSlide.id}
                        className={
                            hasChangedSlide
                                ? 'nv-hero-copy is-slide-change'
                                : 'nv-hero-copy'
                        }
                    >
                        <div
                            className={
                                hasChangedSlide
                                    ? 'hhw_header nv-hero-step-1'
                                    : 'hhw_header reveal-up'
                            }
                            data-reveal-delay="0"
                        >
                            {currentSlide.eyebrow}
                        </div>
                        <h1
                            className={
                                hasChangedSlide ? 'nv-hero-step-2' : 'reveal-up'
                            }
                            data-reveal-delay="90"
                        >
                            {currentSlide.title}
                            {currentSlide.title_highlight ? (
                                <>
                                    {' '}
                                    <span>{currentSlide.title_highlight}</span>
                                </>
                            ) : null}
                        </h1>
                        <h4
                            className={
                                hasChangedSlide ? 'nv-hero-step-3' : 'reveal-up'
                            }
                            data-reveal-delay="180"
                        >
                            {currentSlide.subtitle}
                        </h4>

                        <div className="gd-hero-actions">
                            {currentSlide.primary_cta ? (
                                <PublicActionLink
                                    href={currentSlide.primary_cta.url}
                                    className={
                                        hasChangedSlide
                                            ? 'btn color-bg nv-hero-step-4'
                                            : 'btn color-bg reveal-up'
                                    }
                                >
                                    <span>
                                        {currentSlide.primary_cta.label}
                                    </span>
                                </PublicActionLink>
                            ) : null}

                            {currentSlide.secondary_cta ? (
                                <PublicActionLink
                                    href={currentSlide.secondary_cta.url}
                                    className={
                                        hasChangedSlide
                                            ? 'btn gd-secondary-btn nv-hero-step-5'
                                            : 'btn gd-secondary-btn reveal-up'
                                    }
                                >
                                    <span>
                                        {currentSlide.secondary_cta.label}
                                    </span>
                                </PublicActionLink>
                            ) : null}
                        </div>
                    </div>
                </div>

                {layout !== 'centered_banner' && data.show_code_panel ? (
                    <div
                        className="gd-hero-panel reveal-right"
                        data-reveal-delay="260"
                        aria-hidden="true"
                    >
                        <span className="gd-code-line">
                            <strong>const</strong> studio ={' '}
                            <em>&quot;Nusavera&quot;</em>;
                        </span>
                        <span className="gd-code-line">
                            <strong>const</strong> stack = [
                            <em>&quot;Web&quot;</em>,{' '}
                            <em>&quot;Mobile&quot;</em>,{' '}
                            <em>&quot;API&quot;</em>];
                        </span>
                        <span className="gd-code-line">
                            <strong>const</strong> priority ={' '}
                            <em>&quot;Security&quot;</em>;
                        </span>
                        <div className="gd-panel-status">
                            Ready for custom build
                        </div>
                    </div>
                ) : null}

                <div
                    className="slider-progress-bar"
                    ref={progressRef}
                    style={progressStyle}
                    aria-hidden="true"
                >
                    <span>
                        <svg className="circ" width="50" height="50">
                            <circle
                                className="circ2"
                                cx="25"
                                cy="25"
                                r="23"
                                stroke="rgba(255,255,255,0.4)"
                                strokeWidth="1"
                                fill="none"
                            />
                            <circle
                                className="circ1"
                                cx="25"
                                cy="25"
                                r="23"
                                stroke="#fff"
                                strokeWidth="2"
                                fill="none"
                            />
                        </svg>
                    </span>
                </div>

                <div className="clone-counter" aria-hidden="true">
                    {padTwo(shownCounter)}
                </div>

                <div className="hs_counter" aria-hidden="true">
                    <span
                        className={
                            counterPhase === 'exit'
                                ? 'current is-exit'
                                : counterPhase === 'enter'
                                  ? 'current is-enter'
                                  : 'current'
                        }
                    >
                        {padTwo(shownCounter)}
                    </span>
                    <span className="total">{padTwo(slideCount)}</span>
                </div>

                {slideCount > 1 ? (
                    <div className="hero-slider_control-wrap">
                        <button
                            type="button"
                            className="hsc hsc-prev"
                            onClick={goPrev}
                            aria-label="Previous slide"
                        >
                            <ChevronLeft size={15} aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            className="hsc hsc-next"
                            onClick={goNext}
                            aria-label="Next slide"
                        >
                            <ChevronRight size={15} aria-hidden="true" />
                        </button>
                    </div>
                ) : null}

                {slideCount > 1 ? (
                    <button
                        type="button"
                        className="hsc_pp play-pause_slider"
                        onClick={() => setIsPlaying((prev) => !prev)}
                        aria-label={
                            isPlaying ? 'Pause slideshow' : 'Play slideshow'
                        }
                        aria-pressed={isPlaying}
                    >
                        {isPlaying ? (
                            <Pause size={14} aria-hidden="true" />
                        ) : (
                            <Play size={14} aria-hidden="true" />
                        )}
                    </button>
                ) : null}

                <PublicActionLink
                    href={data.explore_url ?? '#services'}
                    className="start-btn"
                >
                    <span>
                        {data.explore_label ?? 'Explore services'}{' '}
                        <ArrowDown size={13} aria-hidden="true" />
                    </span>
                </PublicActionLink>

                {data.location_badge_label || data.coordinate_lat ? (
                    <PublicActionLink
                        href={data.location_badge_url ?? '#'}
                        className="hero-decor-numb"
                    >
                        <span>{data.coordinate_lat ?? '-6.200000'}</span>
                        <span>{data.coordinate_lng ?? '106.816666'}</span>
                        {data.location_badge_label ? (
                            <div className="hero-decor-numb-tooltip">
                                {data.location_badge_label}
                            </div>
                        ) : null}
                    </PublicActionLink>
                ) : null}

                {slideCount > 1 ? (
                    <div
                        className="hero-slider-wrap_pagination"
                        role="tablist"
                        aria-label="Choose slide"
                    >
                        {activeSlides.map((slide, index) => (
                            <button
                                key={slide.id}
                                type="button"
                                className={
                                    index === currentIndex
                                        ? 'swiper-pagination-bullet swiper-pagination-bullet-active'
                                        : 'swiper-pagination-bullet'
                                }
                                onClick={() => goToSlide(index)}
                                aria-label={`Slide ${index + 1}: ${slide.eyebrow}`}
                                aria-selected={index === currentIndex}
                                role="tab"
                            />
                        ))}
                    </div>
                ) : null}

                <div className="hero-scroll-down-notifer" aria-hidden="true">
                    <div className="mousey">
                        <div className="scroller" />
                    </div>
                    <ChevronDown
                        size={14}
                        className="nv-scroll-chevron"
                        aria-hidden="true"
                    />
                </div>
            </div>
        </div>
    );
}
