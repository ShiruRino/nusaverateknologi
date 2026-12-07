import { useEffect } from 'react';
import type { RefObject } from 'react';
import { prefersReducedMotion } from '@/lib/public-motion';

const REVEAL_SELECTOR =
    '.reveal-up, .reveal-left, .reveal-right, .reveal-scale';

export function useScrollReveal(
    containerRef: RefObject<HTMLElement | null>,
    revealKey?: string | number,
    isReady = true,
): void {
    useEffect(() => {
        const container = containerRef.current;
        if (!container) {
            return;
        }

        const elements = Array.from(
            container.querySelectorAll<HTMLElement>(REVEAL_SELECTOR),
        );

        if (elements.length === 0) {
            return;
        }

        for (const element of elements) {
            const delay = element.dataset.revealDelay;
            if (delay) {
                const clampedDelay = Math.min(Number(delay) || 0, 520);
                element.style.setProperty(
                    '--reveal-delay',
                    `${clampedDelay}ms`,
                );
            }
        }

        if (
            prefersReducedMotion() ||
            typeof IntersectionObserver === 'undefined'
        ) {
            for (const element of elements) {
                element.classList.add('is-revealed');
            }
            return;
        }

        if (!isReady) {
            return;
        }

        const observer = new IntersectionObserver(
            (entries, currentObserver) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) {
                        continue;
                    }
                    entry.target.classList.add('is-revealed');
                    currentObserver.unobserve(entry.target);
                }
            },
            {
                threshold: 0.12,
                rootMargin: '0px 0px -8% 0px',
            },
        );

        let frameOne = 0;
        let frameTwo = 0;

        const viewportHeight = window.innerHeight || 800;
        const initialVisible: HTMLElement[] = [];

        for (const element of elements) {
            if (element.classList.contains('is-revealed')) {
                continue;
            }

            const rect = element.getBoundingClientRect();
            if (rect.top < viewportHeight * 0.94 && rect.bottom > 0) {
                initialVisible.push(element);
            } else {
                observer.observe(element);
            }
        }

        if (initialVisible.length > 0) {
            frameOne = window.requestAnimationFrame(() => {
                frameTwo = window.requestAnimationFrame(() => {
                    for (const element of initialVisible) {
                        element.classList.add('is-revealed');
                    }
                });
            });
        }

        return () => {
            if (frameOne) {
                window.cancelAnimationFrame(frameOne);
            }
            if (frameTwo) {
                window.cancelAnimationFrame(frameTwo);
            }
            observer.disconnect();
        };
    }, [containerRef, revealKey, isReady]);
}
