import '../../css/public.css';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, ReactNode } from 'react';
import { SocialIcon } from '@/components/public/public-icon';
import { PublicLoader } from '@/components/public/public-loader';
import { useScrollReveal } from '@/hooks/use-scroll-reveal';
import { isSafeUrl } from '@/lib/public-html';
import { prefersReducedMotion } from '@/lib/public-motion';
import { about, contact, home } from '@/routes';
import type { SiteSettingsData } from '@/types/cms';

interface PublicLayoutProps {
    siteSettings: SiteSettingsData;
    pageSubtitle: string;
    isPreview?: boolean;
    children: ReactNode;
}

type MenuPhase = 'closed' | 'open' | 'closing';

const INTERACTIVE_CURSOR_SELECTOR =
    'a, button, .btn, textarea, input, .nav-button, .hsc, .hsc_pp, .hero-decor-numb, .aside-show_cf, .close-contact_form, .leaflet-control-zoom, .to-top-btn, .psn_button, .show-phdc, .close-hidden_pdc, .tc-button';

const DRAWER_CLOSE_DURATION_MS = 1150;

export default function PublicLayout({
    siteSettings,
    pageSubtitle,
    isPreview = false,
    children,
}: PublicLayoutProps) {
    const { url } = usePage();
    const pathname = url.split('?')[0].split('#')[0] || '/';
    const [menuPhase, setMenuPhase] = useState<MenuPhase>('closed');
    const [isRevealReady, setIsRevealReady] = useState(() =>
        prefersReducedMotion(),
    );

    const isMenuOpen = menuPhase === 'open';

    const mainRef = useRef<HTMLDivElement>(null);
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const firstNavLinkRef = useRef<HTMLAnchorElement>(null);
    const shouldFocusNavOnOpenRef = useRef(false);
    const closeTimerRef = useRef<number>(0);
    const cursorRef = useRef<HTMLDivElement>(null);
    const cursorItemRef = useRef<HTMLDivElement>(null);

    const handleRevealReady = useCallback(() => {
        setIsRevealReady(true);
    }, []);

    useScrollReveal(mainRef, pathname, isRevealReady);

    const clearCloseTimer = useCallback(() => {
        if (closeTimerRef.current) {
            window.clearTimeout(closeTimerRef.current);
            closeTimerRef.current = 0;
        }
    }, []);

    const closeMenu = useCallback(
        (restoreFocus = false, immediate = false) => {
            shouldFocusNavOnOpenRef.current = false;
            clearCloseTimer();
            cursorItemRef.current?.classList.remove('close-icon');

            if (immediate || prefersReducedMotion()) {
                setMenuPhase('closed');
            } else {
                setMenuPhase((prev) =>
                    prev === 'closed' ? 'closed' : 'closing',
                );
                closeTimerRef.current = window.setTimeout(() => {
                    closeTimerRef.current = 0;
                    setMenuPhase('closed');
                }, DRAWER_CLOSE_DURATION_MS);
            }

            if (restoreFocus) {
                window.requestAnimationFrame(() => {
                    menuButtonRef.current?.focus();
                });
            }
        },
        [clearCloseTimer],
    );

    const handleMenuToggle = (event: ReactMouseEvent<HTMLButtonElement>) => {
        if (menuPhase === 'open') {
            closeMenu(false);
            return;
        }

        clearCloseTimer();
        shouldFocusNavOnOpenRef.current = event.detail === 0;
        setMenuPhase('open');
    };

    useEffect(() => {
        document.body.classList.add('nv-public-body');

        return () => {
            clearCloseTimer();
            document.body.classList.remove('nv-public-body');
        };
    }, [clearCloseTimer]);

    useEffect(() => {
        return router.on('navigate', () => {
            shouldFocusNavOnOpenRef.current = false;
            clearCloseTimer();
            setMenuPhase('closed');
            cursorItemRef.current?.classList.remove(
                'elem_hover',
                'close-icon',
                'white_blur',
                'slider_hover',
            );
        });
    }, [clearCloseTimer]);

    useEffect(() => {
        if (!isMenuOpen) {
            return;
        }

        let focusTimer = 0;
        if (shouldFocusNavOnOpenRef.current) {
            focusTimer = window.setTimeout(() => {
                firstNavLinkRef.current?.focus();
            }, 620);
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                closeMenu(
                    event.detail === 0 || shouldFocusNavOnOpenRef.current,
                );
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            if (focusTimer) {
                window.clearTimeout(focusTimer);
            }
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isMenuOpen, closeMenu]);

    useEffect(() => {
        const isTouchOnlyDevice =
            window.matchMedia('(hover: none) and (pointer: coarse)').matches &&
            !window.matchMedia('(any-hover: hover) and (any-pointer: fine)')
                .matches;

        if (prefersReducedMotion() || isTouchOnlyDevice) {
            return;
        }

        const cursorEl = cursorRef.current;
        const cursorItemEl = cursorItemRef.current;
        if (!cursorEl || !cursorItemEl) {
            return;
        }

        let hasMoved = false;
        let isTouchInput = false;
        let targetX = -100;
        let targetY = -100;
        let currentX = -100;
        let currentY = -100;
        let lastFrameTime = performance.now();
        let animationId = 0;

        const clearHoverStates = () => {
            cursorItemEl.classList.remove(
                'elem_hover',
                'close-icon',
                'white_blur',
                'slider_hover',
            );
        };

        const hideCursor = () => {
            hasMoved = false;
            cursorEl.classList.remove('is-active');
            clearHoverStates();
        };

        const updateHoverState = (target: EventTarget | null) => {
            const element = target instanceof Element ? target : null;
            if (!element) {
                clearHoverStates();
                return;
            }

            if (element.closest('.nav-overlay.is-visible')) {
                cursorItemEl.classList.add('close-icon');
                cursorItemEl.classList.remove(
                    'elem_hover',
                    'white_blur',
                    'slider_hover',
                );
                return;
            }

            cursorItemEl.classList.remove('close-icon');
            const isInteractive = Boolean(
                element.closest(INTERACTIVE_CURSOR_SELECTOR),
            );
            cursorItemEl.classList.toggle('elem_hover', isInteractive);

            const inColumnWrap = Boolean(element.closest('.column-wrap'));
            cursorItemEl.classList.toggle(
                'white_blur',
                inColumnWrap && !isInteractive,
            );

            const inCarousel = Boolean(
                element.closest(
                    '[data-cursor-slider="true"], .gd-carousel-viewport, .testimonilas-carousel',
                ),
            );
            cursorItemEl.classList.toggle(
                'slider_hover',
                inCarousel && !isInteractive,
            );
        };

        const animate = (now: number) => {
            const deltaMs = Math.min(50, Math.max(1, now - lastFrameTime));
            lastFrameTime = now;

            if (hasMoved) {
                const lerpFactor = 1 - Math.pow(1 - 0.15, deltaMs / 16.667);
                currentX += (targetX - currentX) * lerpFactor;
                currentY += (targetY - currentY) * lerpFactor;
                cursorEl.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
            }
            animationId = window.requestAnimationFrame(animate);
        };

        const handlePointerDown = (event: PointerEvent) => {
            if (event.pointerType === 'touch') {
                isTouchInput = true;
                hideCursor();
            } else {
                isTouchInput = false;
            }
        };

        const handleTouchStart = () => {
            isTouchInput = true;
            hideCursor();
        };

        const handleMouseMove = (event: MouseEvent) => {
            if (
                isTouchInput ||
                ('pointerType' in event &&
                    (event as PointerEvent).pointerType === 'touch')
            ) {
                return;
            }

            targetX = event.clientX;
            targetY = event.clientY;
            if (!hasMoved) {
                hasMoved = true;
                currentX = targetX;
                currentY = targetY;
                cursorEl.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
                cursorEl.classList.add('is-active');
                updateHoverState(event.target);
            }
        };

        const handleMouseOver = (event: MouseEvent) => {
            if (!hasMoved || isTouchInput) {
                return;
            }
            updateHoverState(event.target);
        };

        window.addEventListener('pointerdown', handlePointerDown, {
            passive: true,
        });
        window.addEventListener('touchstart', handleTouchStart, {
            passive: true,
        });
        window.addEventListener('mousemove', handleMouseMove, {
            passive: true,
        });
        document.addEventListener('mouseover', handleMouseOver);
        document.addEventListener('mouseleave', hideCursor);
        window.addEventListener('blur', hideCursor);
        animationId = window.requestAnimationFrame(animate);

        return () => {
            window.cancelAnimationFrame(animationId);
            window.removeEventListener('pointerdown', handlePointerDown);
            window.removeEventListener('touchstart', handleTouchStart);
            window.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseover', handleMouseOver);
            document.removeEventListener('mouseleave', hideCursor);
            window.removeEventListener('blur', hideCursor);
            hideCursor();
        };
    }, []);

    const { branding, contact: contactInfo, social_links } = siteSettings;
    const mailtoHref = contactInfo.email ? `mailto:${contactInfo.email}` : '';
    const activeSocialLinks = social_links.filter(
        (item) => item.is_active && isSafeUrl(item.url),
    );

    const navItems = [
        { label: 'Beranda', route: home(), active: pathname === home.url() },
        {
            label: 'Tentang Kami',
            route: about(),
            active: pathname === about.url(),
        },
        {
            label: 'Kontak',
            route: contact(),
            active: pathname === contact.url(),
        },
    ];

    const navHolderClass =
        menuPhase === 'open'
            ? 'nav-holder nh_vis is-open'
            : menuPhase === 'closing'
              ? 'nav-holder nh_vis is-closing'
              : 'nav-holder';

    const navOverlayClass =
        menuPhase === 'open'
            ? 'nav-overlay is-visible'
            : menuPhase === 'closing'
              ? 'nav-overlay is-closing'
              : 'nav-overlay';

    return (
        <>
            <Head>
                <link
                    head-key="nv-font-preconnect"
                    rel="preconnect"
                    href="https://fonts.googleapis.com"
                />
                <link
                    head-key="nv-font-preconnect-static"
                    rel="preconnect"
                    href="https://fonts.gstatic.com"
                    crossOrigin="anonymous"
                />
                <link
                    head-key="nv-google-fonts"
                    href="https://fonts.googleapis.com/css2?family=Mukta+Vaani:wght@200;300;400;500;600;700;800&family=Oswald:wght@500;700&family=Roboto:wght@500&display=swap"
                    rel="stylesheet"
                />
            </Head>

            <div id="main" className="nv-public" ref={mainRef}>
                <PublicLoader onRevealReady={handleRevealReady} />

                <header className="main-header">
                    <Link
                        href={home()}
                        className="logo-holder gd-logo-holder"
                        aria-label={branding.site_name}
                    >
                        <img
                            src={branding.logo_url}
                            alt={branding.logo_alt || branding.site_name}
                        />
                    </Link>

                    <button
                        ref={menuButtonRef}
                        type="button"
                        className={
                            isMenuOpen ? 'nav-button cmenu' : 'nav-button'
                        }
                        aria-expanded={isMenuOpen}
                        aria-controls="nv-public-nav"
                        aria-label={
                            isMenuOpen
                                ? 'Close navigation menu'
                                : 'Open navigation menu'
                        }
                        onClick={handleMenuToggle}
                    >
                        <span className="ncs" aria-hidden="true" />
                        <span className="nos" aria-hidden="true" />
                        <span className="nbs" aria-hidden="true" />
                        <span className="menu-button-text" aria-hidden="true">
                            Menu
                        </span>
                    </button>

                    <div className="header-contacts">
                        <Link href={contact()} className="contacts-btn">
                            {branding.header_cta_label}
                        </Link>
                        {isSafeUrl(mailtoHref) && (
                            <ul>
                                <li>
                                    <span>{branding.header_write_label}</span>
                                    <a href={mailtoHref}>{contactInfo.email}</a>
                                </li>
                            </ul>
                        )}
                    </div>
                </header>

                <aside
                    className="left-header"
                    aria-label="Nusavera decorative rail and social links"
                >
                    <span className="lh_dec color-bg" aria-hidden="true" />
                    {activeSocialLinks.length > 0 && (
                        <div className="left-header_social">
                            <ul>
                                {activeSocialLinks.map((social) => (
                                    <li key={social.id}>
                                        <a
                                            href={social.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={social.label}
                                            title={social.label}
                                        >
                                            <SocialIcon
                                                platform={social.platform}
                                                size={15}
                                            />
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </aside>

                <div className="hc_dec_color">
                    <div className="page-subtitle">
                        <span
                            key={pageSubtitle}
                            className={
                                isRevealReady
                                    ? 'is-subtitle-visible'
                                    : undefined
                            }
                        >
                            {pageSubtitle}
                        </span>
                    </div>
                </div>

                {isPreview && (
                    <div
                        className="nv-preview-banner"
                        role="status"
                        aria-live="polite"
                    >
                        <span>Draft Preview Mode — Not Published</span>
                        <span>Nusavera CMS</span>
                    </div>
                )}

                <div
                    className={navOverlayClass}
                    onClick={() => closeMenu(false)}
                    aria-hidden="true"
                />

                <div
                    id="nv-public-nav"
                    className={navHolderClass}
                    aria-hidden={!isMenuOpen}
                >
                    <div className="nav-holder-wrap">
                        <div className="nav-container fl-wrap">
                            <nav
                                className="nav-inner"
                                aria-label="Primary navigation"
                            >
                                <div className="sliding-menu">
                                    <ul>
                                        {navItems.map((item, index) => (
                                            <li key={item.route.url}>
                                                <Link
                                                    ref={
                                                        index === 0
                                                            ? firstNavLinkRef
                                                            : undefined
                                                    }
                                                    href={item.route}
                                                    className={
                                                        item.active
                                                            ? 'act-link'
                                                            : undefined
                                                    }
                                                    tabIndex={
                                                        isMenuOpen ? 0 : -1
                                                    }
                                                    onClick={() =>
                                                        closeMenu(
                                                            false,
                                                            !item.active,
                                                        )
                                                    }
                                                >
                                                    {item.label}
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </nav>
                        </div>

                        <div className="nav-footer">
                            <span>{branding.copyright_text}</span>
                        </div>
                        <div
                            className="nav-holder-wrap_line"
                            aria-hidden="true"
                        />
                        <div
                            className="nav-holder-wrap_dec"
                            aria-hidden="true"
                        />
                    </div>
                </div>

                <div id="wrapper">{children}</div>

                <div className="element" ref={cursorRef} aria-hidden="true">
                    <div className="element-item" ref={cursorItemRef} />
                </div>
            </div>
        </>
    );
}
