import { useEffect, useState } from 'react';
import { prefersReducedMotion } from '@/lib/public-motion';

interface PublicLoaderProps {
    onRevealReady?: () => void;
}

/**
 * Replicates legacy/js/scripts.js `firstLoad()` timing:
 * - Counter ticks 0 -> 99 every 13ms
 * - t=1200ms: `.loading-text-container` slides up -150px & fades out (1000ms Expo.easeInOut)
 * - t=2200ms: `.loader-anim` dark curtain lifts up (800ms Expo.easeInOut)
 * - t=2400ms: `.loader-anim2` teal curtain lifts up (800ms Expo.easeInOut)
 * - t=3250ms: unmounts cleanly
 */
export function PublicLoader({ onRevealReady }: PublicLoaderProps) {
    const [skipLoader] = useState(() => prefersReducedMotion());
    const [count, setCount] = useState(0);
    const [textExiting, setTextExiting] = useState(false);
    const [curtain1Up, setCurtain1Up] = useState(false);
    const [curtain2Up, setCurtain2Up] = useState(false);
    const [isDone, setIsDone] = useState(() => prefersReducedMotion());

    useEffect(() => {
        if (skipLoader) {
            onRevealReady?.();
            return;
        }

        let counter = 0;
        const countInterval = window.setInterval(() => {
            counter += 1;
            if (counter >= 100) {
                window.clearInterval(countInterval);
                return;
            }
            setCount(counter);
        }, 13);

        const textTimer = window.setTimeout(() => {
            setTextExiting(true);
        }, 1200);

        const curtain1Timer = window.setTimeout(() => {
            setCurtain1Up(true);
            onRevealReady?.();
        }, 2200);

        const curtain2Timer = window.setTimeout(() => {
            setCurtain2Up(true);
        }, 2400);

        const doneTimer = window.setTimeout(() => {
            setIsDone(true);
        }, 3250);

        return () => {
            window.clearInterval(countInterval);
            window.clearTimeout(textTimer);
            window.clearTimeout(curtain1Timer);
            window.clearTimeout(curtain2Timer);
            window.clearTimeout(doneTimer);
        };
    }, [skipLoader, onRevealReady]);

    if (isDone) {
        return null;
    }

    return (
        <div
            className={curtain2Up ? 'loader is-clearing' : 'loader'}
            aria-hidden="true"
        >
            <div
                className={
                    textExiting
                        ? 'loading-text-container is-exiting'
                        : 'loading-text-container'
                }
            >
                <span className="loading-text">
                    Load<strong>ing</strong>
                </span>{' '}
                <span className="loader_count">{count}</span>
            </div>
            <div className={curtain1Up ? 'loader-anim is-up' : 'loader-anim'} />
            <div
                className={
                    curtain2Up
                        ? 'loader-anim2 color-bg is-up'
                        : 'loader-anim2 color-bg'
                }
            />
        </div>
    );
}
