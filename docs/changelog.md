# Changelog

## 2026-12-04 — Planning / foundation preparation

- Recorded agreed architecture and scope, local database learning boundary, Git safety, Boost integration approach and verified starter baseline in this draft documentation pack.
- User reported successful local MySQL connection, database creation, PHP configuration cleanup, Laravel Installer upgrade and clean global Composer audit.
- Full temporary starter verification: Laravel 13.45.0, Fortify 1.44.0, Boost 2.11.1, shadcn files present, 47 routes, frontend build passed (2.31s; optional fontaine warning).
- Repository integration, final full-starter audit, application tests, DB configuration/migrations and skill discovery are not verified. Documentation prepared for review, not yet applied to repository. No commit reference for this draft.

## 2026-12-04 — NSV-01: repository integration and dependency verification

- Applied project documentation and custom Boost guidelines; verified Nusavera rules, Section 8 communication/skills rules and Completion Gate in generated `AGENTS.md`.
- Installed Karpathy Guidelines as a project-local custom skill and ran `php artisan boost:update` successfully. Verified eight generated skill directories, including Karpathy Guidelines.
- Preserved the original website under `legacy/` and copied the full Laravel React starter kit into `nusaverateknologi` without replacing `.git`. Robocopy reported 283 files copied, zero failures and exit code 3; storage/cache directory scaffolding was copied separately.
- Verified branch `feat/cms-development`, original Git history at baseline `95bc157`, legacy entry page, documentation, Artisan, Karpathy skill and `.env.example`. Confirmed `.env` was absent after integration.
- Installed dependencies from lock files: `npm ci` (202 packages, zero reported vulnerabilities) and `composer install` (156 packages, successful package discovery).
- Verified Laravel 13.45.0, PHP 8.4.28, all Composer platform requirements and a clean Composer security audit. Frontend build passed in 14.40s (2,328 modules transformed); Wayfinder generation succeeded.
- Reviewed Boost configuration for Codex, Antigravity and Zed: relative `php artisan boost:mcp` commands, eight configured skills and no explicit reference to the temporary starter path. Actual MCP connections and agent skill discovery remain untested.
- Reviewed starter CI and Dependabot configuration. CI uses PHP 8.4 and Node 22 (local Node 24.20.0); database isolation and CI execution still need verification. No CI changes made.
- Non-blocking warnings: deprecated `yuku-parser`/`yuku-core` packages and optional `fontaine` fallback optimization. No dependency upgrades performed.
- Application runtime, tests, database connection from Laravel, migrations, admin provisioning and authentication behavior are not yet verified. User-led database learning is next. No new commit or push reported; `95bc157` is the existing legacy baseline, not a commit for this batch.

## 2026-12-04 — NSV-01: foundation completion and verification

- **Phase & purpose:** Completed NSV-01 foundation setup, local database provisioning, authentication hardening baseline, and full CI/test verification prior to CMS schema design.
- **Verified implementation & environment:** Laravel 13.45.0, PHP 8.4, React 19, Inertia 3, TypeScript, Tailwind CSS 4, and Laravel Boost 2.11.1 on `feat/cms-development`.
- **Database & auth setup:** Configured local MySQL (`nusavera_cms`), ran 5 initial migrations (10 tables), provisioned the first admin account via interactive `AdminSeeder`, removed demo account seeding from `DatabaseSeeder`, disabled public registration on backend and frontend, and verified manual admin login.
- **Checks & test results (SQLite in-memory):**
    - `RegistrationTest`: 2 passed, 4 assertions.
    - Full test suite: 42 passed, 147 assertions.
    - Production frontend build: passed.
    - `composer ci:check`: passed (Oxfmt 78 files, Oxlint 63 files with 0 warnings/errors, TypeScript 0 errors, Laravel Pint 56 files, PHPStan/Larastan 40 files; `legacy/` excluded per config).
- **MCP & skills verification:** Verified 8 project skills in `.agents/skills` (including `karpathy-guidelines`) and live Laravel Boost MCP connection via AGY in Zed ACP (`application-info` resource, `get-absolute-url`, `database-connections`).
- **Commit reference:** Committed as foundation baseline `2c8e8a3` on `feat/cms-development`.

## 2026-12-07 — NSV-00A / NSV-00B / NSV-00C: legacy audit & CMS architecture finalization

- **Phase & purpose:** Finalized NSV-00 CMS database ERD, Structured Section Builder content schema, and project planning documentation based on the read-only NSV-00A legacy audit and approved scope decisions. Prior foundation baseline: `2c8e8a3`.
- **Changes:**
    - Updated `docs/database.md` with the final Mermaid ERD, cardinality, data dictionary, foreign keys, and transaction/locking/compatibility rules for `content_documents`, `content_snapshots`, `media`, `content_snapshot_media`, and `contact_inquiries` (reusing `users`).
    - Created `docs/content-schema.md` as the single source of truth for JSON envelopes, UUID-keyed repeatable items, the 14-type section registry, default/proposed layout variants, Global Settings (`site_settings`), validation/sanitization/media-protection contracts, public Inertia props, and admin form contracts.
    - Synchronized `docs/scope.md`, `docs/architecture.md`, `docs/roadmap.md`, and `docs/checkpoint.md` with the approved Section Builder scope and clarified NSV-02 (`NSV-02A` Public Layout & Legacy Slicing, `NSV-02B` Public Pages).
- **Checks:** Documentation-only batch; `npm run check` (`vp check`) passed (Oxfmt & Oxlint). No migrations, source code, or database writes performed.
- **Remaining risks / pending review:** Confirm private-disk media delivery (`GET /media/{media}`) vs cPanel static serving performance, exact layout variants & icon allowlists, and replacement of legacy placeholder assets/contact data before production release; self-service account deletion remains to be disabled in NSV-03.

## 2026-12-07 — NSV-02: Public Website Slicing & Migration

- **Phase & purpose:** Migrated the three active Nusavera public pages (`Home`, `About`, `Contact`) from `legacy/` HTML/CSS/jQuery into Laravel 13 + Inertia v3 + React 19 + TypeScript while isolating public styling from admin Tailwind/shadcn CSS and preparing schema-aligned contracts for NSV-04.
- **Changes:**
    - Added public routes (`/`, `/about`, `/contact`) via `app/Http/Controllers/PublicPageController.php` and `routes/web.php`, generated Wayfinder route/form helpers, and exempted `public/*` Inertia pages from admin `AppLayout` in `resources/js/app.tsx` plus dark `#060a13` anti-FOUC handling in `resources/views/app.blade.php`.
    - Installed `leaflet` (`^1.9.4`) and `@types/leaflet` (`^1.9.23`), copied clean legacy images/SVGs to `public/images/public/`, and replaced external `skillicons.dev` dependencies with 9 local tech SVG icons (`public/images/public/tech/*.svg`).
    - Created isolated stylesheet `resources/css/public.css` scoped to `body.nv-public-body` / `.nv-public` (fixing malformed legacy media queries and removing missing Font Awesome Pro pseudo-elements).
    - Defined TypeScript contracts (`resources/js/types/cms.ts`), schema-aligned development fixtures (`resources/js/data/public-fixtures.ts`), URL/rich-text sanitization helpers (`resources/js/lib/public-html.ts`), Lucide icon allowlist mapper (`public-icon.tsx`), safe action link (`public-action-link.tsx`), scroll reveal hook (`use-scroll-reveal.ts`), `PublicLayout`, all 14 structured section components + `SectionRenderer`, and pages `resources/js/pages/public/{home,about,contact}.tsx`.
    - Added `tests/Feature/PublicPagesTest.php` covering `/`, `/about`, `/contact`, and `404` on inactive legacy `.html`/`.php` paths.
- **Checks & test results:**
    - `composer ci:check`: passed (`vp check` 107 files formatted, 90 files linted with 0 warnings/errors; `tsc --noEmit` 0 errors; Laravel Pint passed; PHPStan 0 errors; Pest 53 passed, 185 assertions).
    - `npm run build` (`vp build`): passed (2,355 modules transformed; isolated `public-layout-*.css` generated cleanly).
- **Remaining risks / unverified items:** Live browser visual QA (desktop/mobile responsive breakpoints, navigation drawer, hero carousel, About scroll-spy/progress indicator, Contact flip card & OSM tile rendering) has not been executed in a headless/interactive browser yet; contact form intentionally shows client validation and frontend-only preview feedback until NSV-05; unverified legacy placeholder assets (`legalitas-nusavera.png`, `team/1..3.png`) and contact data remain for local dev only.

## 2026-12-07 — NSV-02C: Visual Parity & Bug Fixing

- **Phase & purpose:** Fixed five visual and behavioral regressions identified during manual comparison of the migrated public pages (`/`, `/about`, `/contact`) against `legacy/`, without altering CMS architecture, TypeScript contracts, static fixtures, admin/auth functionality, or `legacy/`.
- **Changes:**
    - **About Hero (`resources/css/public.css`):** Set explicit `top: 0; left: 0; width: 100%; height: 100%;` on `.fixed-column-wrap-content` and added `width: 100%;` inside `@media (max-width: 1500px)` so the hero background fills 100% width instead of shrink-wrapping to ~40% and pulling `.scroll-notifer` over `About Nusavera`; added clearfix on `.fixed-column-wrap_title` and `@media (max-width: 900px)` positioning for `.scroll-notifer` while preserving `>1500px` split-screen.
    - **Custom Cursor (`resources/js/layouts/public-layout.tsx`, `resources/css/public.css`):** Hid `.element` (`opacity: 0; visibility: hidden; transform: translate3d(-100px, -100px, 0)`) until the first mouse move so it no longer renders stuck at `(0, 0)` on initial load; restored smooth `0.16` lerp tracking, `Element` hover detection (covering `<svg>` icons inside buttons/links), `elem_hover`/`white_blur`/`slider_hover`/`close-icon` states, `pointer-events: none`, touch input suppression, `@media (any-hover: none)`, and `prefers-reduced-motion: reduce` support.
    - **Navigation Drawer & Hamburger/Close Icon (`resources/js/layouts/public-layout.tsx`, `resources/css/public.css`):** Added `position: relative;` on `.nav-container` + `fl-wrap` so links stack above `.nav-holder-wrap_dec`; aligned z-index hierarchy (`left-header: 222`, `main-header`/`hc_dec_color: 220`, `nav-holder: 215`, `nav-overlay: 210`) so the header and rail stay undimmed; matched legacy drawer proportions, `#222`/`#313131` surfaces, and `<span>` copyright footer; only auto-focused the first nav link on keyboard toggle; restored `.nav-button` span order (`ncs`, `nos`, `nbs`) and symmetrical `.cmenu` `X` geometry with centered `MENU` label.
    - **Contact Page & Leaflet Map (`resources/css/public.css`, `resources/js/components/public/sections/contact-section.tsx`, `resources/js/components/public/sections/contact-map.tsx`):** Placed `.aside-show_cf` as a direct child of `.content-front` at `right: 60px; top: 50%` with `padding-right: 65px` on `.contact-details` (reset on `<=564px`) to prevent text overlap; set desktop `.content.gd-contact` height (`calc(100vh - 80px)`) and card `padding: 70px 50px`; restored Leaflet right-center circular halo zoom controls (`.map-container .leaflet-left`), marker anchor/popup offsets, and `requestAnimationFrame` `invalidateSize` + desktop pan offset.
- **Checks & visual verification:**
    - Headless Edge CDP screenshots & DOM inspection verified `/about` (`1920x1080`, `1440x900`, `390x844`), `/` (`1440x900`), `/contact` (`1440x900` front + 3D flip + `390x844`), open drawer (`1440x900`, `390x844`), and cursor tracking/hover states (`prefers-reduced-motion: no-preference` and `reduce`).
    - `npm run check:fix`, `npm run build`, and `composer ci:check` executed after final edits (see latest verified output).
- **Remaining risks / unverified items:** Physical touchscreen/iOS/Android browsers were not tested directly (verified via Edge device emulation); admin/dashboard pages were not manually re-checked in browser after NSV-02C edits (changes remain scoped to `.nv-public`). Uncommitted working tree changes on `feat/cms-development`.

## 2026-12-07 — NSV-02D: Animation Parity Audit & Polish

- **Phase & purpose:** Audited all animations across `/`, `/about`, and `/contact` against `legacy/js/scripts.js` and `legacy/css/style.css` and replicated legacy motion timing, easing, and choreography in React + CSS without adding new dependencies or legacy jQuery/GSAP/Swiper plugins.
- **Changes:**
    - **Initial Page Loader (`resources/js/components/public/public-loader.tsx`, `resources/css/public.css`, `resources/js/layouts/public-layout.tsx`):** Replicated `legacy/js/scripts.js` `firstLoad()` — `Load`<strong>`ing`</strong> + `0 -> 99` counter (`13ms` tick), text exit at `1200ms` (`-150px` + fade over `1000ms`), `#070b14` dark curtain wipe at `2200ms` (`800ms`) triggering `onRevealReady`, `#0eb4ad` teal curtain wipe at `2400ms` (`800ms`, `pointer-events: none`), and clean unmount at `3250ms` (skipped immediately under `prefers-reduced-motion: reduce`).
    - **Navigation Drawer Choreography (`resources/js/layouts/public-layout.tsx`, `resources/css/public.css`):** Implemented 3-stage state machine (`closed` / `open` / `closing`, `1150ms` close sequence) with `Expo.easeInOut` (`cubic-bezier(0.87, 0, 0.13, 1)`) staggered open (`dec` 0ms/600ms -> `footer` 300ms/600ms & `line` 300ms/1200ms -> `nav-inner` 600ms/800ms; `overlay` 500ms) and reverse close (`line` 0ms/300ms -> `footer` 300ms/200ms & `nav-inner` 300ms/400ms -> `dec` 700ms/400ms & `overlay` 700ms/450ms) with transparent `.nav-holder-wrap` so `#222` `.nav-holder-wrap_dec` sweeps cleanly.
    - **Home Hero Carousel (`resources/js/components/public/sections/hero-carousel-section.tsx`, `resources/css/public.css`):** Replaced opacity crossfade with horizontal sliding track (`1100ms cubic-bezier(0.77, 0, 0.175, 1)`) + `±18%` inner parallax + pointer swipe + `data-cursor-slider="true"`; added staggered initial scroll reveal and per-slide copy entrance (`nv-hero-copy-in`), vertical `.hs_counter .current` exit/enter animation, isolated slide-change effect from Play/Pause toggle, dual-ring `.slider-progress-bar` (`.circ2` track + `.circ1` animated ring synced via `--hero-progress-duration`), `1100ms` `.hc_dec.start_anim` `scale(2.5)` dot expansion, and `.nv-scroll-chevron` beneath `.mousey`.
    - **Scroll Reveal, Smooth Scroll & Micro-interactions (`resources/js/lib/public-motion.ts`, `resources/js/hooks/use-scroll-reveal.ts`, `resources/js/components/public/public-action-link.tsx`, `resources/js/pages/public/about.tsx`, `resources/js/components/public/sections/{section-chrome,company-values-section,contact-section}.tsx`, `resources/css/public.css`):** Synced `useScrollReveal` to `PublicLoader` `onRevealReady` with double-`rAF` above-the-fold reveal + `520ms` delay cap; staggered `.section-title` `h3`/`p`, `.gd-suportif-photo` (`reveal-scale`), and `.contact-details` items; added `rAF` `Power2` `smoothScrollTo` (`1000ms` anchor, `1200ms` About nav, `1600ms` back-to-top) with user-scroll cancel; added `.page-subtitle span` slide-up entrance; matched button hover delays (`0.1s` / `0.2s`); normalized cursor lerp to `0.15` at 60Hz across refresh rates with `1000ms` hover bloom; delayed Contact 3D flip auto-focus to `920ms`; animated mobile About `.page-scroll-nav_wrap ul` drawer smoothly.
- **Intentional non-1:1 differences vs legacy:** Pure React + CSS `cubic-bezier` + `rAF` instead of jQuery/GSAP/Swiper/`niceScroll`; unused `.page-load` (4-bar `$.coretemp`, zero `.ajax` links in legacy) omitted; dynamic CMS hero copy & no `mousewheel` scroll hijack; strict `prefers-reduced-motion: reduce` compliance; inactive legacy plugins omitted.
- **Checks & live verification:**
    - Headless Edge CDP verified loader timeline (`t=450ms` count `28`, `t=1400ms` `99` + `.is-exiting`, `t=2300ms` `.loader-anim.is-up` + hero reveal + subtitle visible, `t=2550ms` `.loader-anim2.is-up`, `t=3450ms` unmounted), drawer 3-stage open/close computed transitions, Home Hero horizontal slide + counter `is-exit`/`is-enter` + `.hc_dec.start_anim` + pause isolation, mobile About filter drawer (`390x844`), Contact 3D flip delayed focus (`#nv-contact-name`), and `prefers-reduced-motion: reduce` immediate loader skip.
    - `npm run check:fix`, `npm run build`, and `composer ci:check` passed (see verified completion summary).
- **Remaining risks / unverified items:** Physical touchscreen/mobile devices not tested directly; OS-level `prefers-reduced-motion: reduce` disables/shortens animations in React by design; admin/dashboard not re-checked in browser after `.nv-public`-scoped edits. Uncommitted working tree changes on `feat/cms-development`.
