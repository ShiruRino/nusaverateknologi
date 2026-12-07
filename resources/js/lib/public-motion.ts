export function prefersReducedMotion(): boolean {
    if (typeof window === 'undefined' || !window.matchMedia) {
        return false;
    }

    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

let activeScrollFrame = 0;
let activeCancelCleanup: (() => void) | null = null;

function cancelActiveSmoothScroll(): void {
    if (activeScrollFrame) {
        window.cancelAnimationFrame(activeScrollFrame);
        activeScrollFrame = 0;
    }

    if (activeCancelCleanup) {
        activeCancelCleanup();
        activeCancelCleanup = null;
    }
}

function easeInOutPower2(progress: number): number {
    return progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;
}

export function smoothScrollTo(targetY: number, durationMs = 1000): void {
    if (typeof window === 'undefined') {
        return;
    }

    cancelActiveSmoothScroll();

    const clampedTarget = Math.max(0, Math.round(targetY));

    if (prefersReducedMotion() || durationMs <= 0) {
        window.scrollTo(0, clampedTarget);
        return;
    }

    const startY = window.scrollY;
    const distance = clampedTarget - startY;

    if (Math.abs(distance) < 2) {
        window.scrollTo(0, clampedTarget);
        return;
    }

    const handleUserInterrupt = () => {
        cancelActiveSmoothScroll();
    };

    const handleKeyInterrupt = (event: KeyboardEvent) => {
        if (
            event.key === 'ArrowUp' ||
            event.key === 'ArrowDown' ||
            event.key === 'PageUp' ||
            event.key === 'PageDown' ||
            event.key === 'Home' ||
            event.key === 'End' ||
            event.key === ' '
        ) {
            cancelActiveSmoothScroll();
        }
    };

    window.addEventListener('wheel', handleUserInterrupt, { passive: true });
    window.addEventListener('touchstart', handleUserInterrupt, {
        passive: true,
    });
    window.addEventListener('keydown', handleKeyInterrupt, { passive: true });

    activeCancelCleanup = () => {
        window.removeEventListener('wheel', handleUserInterrupt);
        window.removeEventListener('touchstart', handleUserInterrupt);
        window.removeEventListener('keydown', handleKeyInterrupt);
    };

    const startTime = performance.now();

    const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        const eased = easeInOutPower2(progress);

        window.scrollTo(0, startY + distance * eased);

        if (progress < 1) {
            activeScrollFrame = window.requestAnimationFrame(step);
        } else {
            cancelActiveSmoothScroll();
        }
    };

    activeScrollFrame = window.requestAnimationFrame(step);
}
