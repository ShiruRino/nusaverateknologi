# Architecture

## Decision

Modern monolith: one Laravel 13 application, one React 19 / TypeScript frontend with isolated public and admin layouts, Inertia v3 props/forms, Laravel routes, and Fortify session authentication. No separate SPA router, REST API, Sanctum, or TanStack Query. Vite builds assets via project scripts; no Node runtime required on hosting when SSR is disabled.

```mermaid
flowchart TD
    P[Public React pages] --> I[Inertia]
    A[Admin React Section Builder] --> I
    I --> L[Laravel controllers, FormRequests, auth & locking]
    L --> D[(MySQL: content_documents, content_snapshots, media, inquiries)]
    L --> S[Private Media Storage & Controlled Delivery]
```

## Content & Storage Architecture

- **Hybrid Document + Snapshot Model:** Fixed `content_documents` (`home`, `about`, `contact`, `site_settings`) each hold at most one `draft` and one `published` JSON snapshot in `content_snapshots` (see [database.md](database.md) and [content-schema.md](content-schema.md)).
- **Structured Section Builder:** Public pages compose ordered, typed sections from an allowlisted registry with supported layout variants and UUID-keyed repeatable items. Essential sections (`hero_carousel`, `about_hero`, `contact`) are protected from deletion and hiding.
- **Atomic Persistence & Locking:** Draft saves, discard-draft resets, and publishes lock the parent `content_documents` row and referenced `media` rows inside a database transaction while syncing `content_snapshot_media`.
- **Centralized Immutable Media:** Uploaded media metadata lives in `media`; replacing an asset creates a new `media` record. Files are stored privately and served through an access-checked Laravel route so unpublished media is never exposed publicly. SVG uploads require sanitization or trusted built-in assets.

## Admin Design System, Auth & Foundation

- **Visual Tokens & Typography:** Built exclusively on Tailwind CSS v4 and existing shadcn/ui primitives (`resources/css/app.css`) using `Plus Jakarta Sans` (`400/500/600/700`) and Nusavera brand tokens (`--color-brand-primary: #0eb4ad`, `--color-brand-secondary: #083d8e`, `--color-brand-dark: #070b14`), soft neutral light canvas (`#f4f6fa`), `rounded-[20px]` elevated white cards, and Lucide icons.
- **Light & Dark Mode:** Supports light and dark themes via `HandleAppearance` middleware, anti-FOUC initialization in `resources/views/app.blade.php`, and `useAppearance` (`resources/js/hooks/use-appearance.tsx`). Defaults to `light` for new users while preserving any existing user-stored preference (`light`, `dark`, or `system`). Dark surfaces use `#070b14` canvas, `#0b1120` sidebar, and `#0e1525` cards.
- **Reusable Admin Layout (`AppLayout` / `AppSidebarLayout`):** Collapsible desktop sidebar (`expanded` + icon-only `collapsed` with tooltips) and mobile slide-over drawer, paired with a sticky topbar containing dynamic breadcrumbs, language switcher, theme toggle, and profile dropdown (Account Settings, Security, Appearance, Logout).
- **Navigation & Component Conventions:** Sidebar groups are organized into **Workspace** (`Dashboard`, `Pages`, `Media Library`, `Contact Inquiries`, `Preview Website`), **Management** (`Activity`, `Users`, `SEO`), and **System** (`Global Settings`, external `View Public Website`). Reusable admin UI primitives live under `resources/js/components/admin/` (`AdminPageHeader`, `AdminStatCard`, `AdminStatusBadge`, `AdminTableShell`, `LanguageSwitcher`, `AdminRouteSkeleton`) with typed props in `resources/js/types/admin.ts` and Wayfinder route helpers (`@/routes/*`).
- **Authentication Branding & Hardening:** All Fortify auth pages (`login`, `forgot-password`, `reset-password`, `verify-email`, `confirm-password`, `two-factor-challenge`) share branded `AuthSimpleLayout` with Nusavera logo, language switcher, and theme toggle. Account Settings (`profile`, `security`, `appearance`) reuse the Nusavera design system. Public registration remains disabled (`config/fortify.php`), and self-service account deletion is completely removed across routes (`routes/settings.php`), controller (`ProfileController`), request (`ProfileDeleteRequest` deleted), and UI (`delete-user.tsx` deleted), leaving only a read-only policy notice on Profile settings.
- **Bilingual Admin & Auth Localization (`id` / `en`):** Admin and authentication pages default to Bahasa Indonesia (`id`) with English (`en`) as an alternative, persisted via session and unencrypted `admin_locale` cookie (`HandleLocale` middleware, `POST /locale` via `LocaleController` + `UpdateLocaleRequest` allowlist `['id', 'en']` with `throttle:30,1`) without database tables or columns. Backend auth/password/validation translations live in `lang/{id,en}/` and `lang/id.json`; typed frontend dictionaries live in `resources/js/lib/admin-i18n.ts` and sync `<html lang>`. Public website routes (`/`, `/about`, `/contact`) stay strictly isolated on `lang="en"`.
- **Real Navigation Skeleton Loading:** `useAdminNavigationLoading` (`resources/js/hooks/use-admin-navigation-loading.ts`) subscribes to real Inertia v3 router events (`start` -> cleared on `finish`, `cancel`, `error`, `httpException`, `networkError`, `navigate`) with zero artificial delay, rendering route-matched skeletons (`admin-skeletons.tsx`) inside the main content area (`aria-busy`) while keeping sidebar and topbar mounted and respecting `prefers-reduced-motion: reduce`.
- **Authentic Favicons & Tab Titles:** Authentic Nusavera favicons (`public/favicon.ico`, `public/favicon-16x16.png`, `public/favicon-32x32.png`, `public/apple-touch-icon.png`) replace starter Laravel SVGs (`public/favicon.svg` removed; `AppLogoIcon` uses `/apple-touch-icon.png`). `resources/js/app.tsx` and `resources/views/app.blade.php` format admin/auth titles as `{Title} - Nusavera CMS` while keeping public SEO titles untouched without CMS suffixes.

## Routes, Isolation & Deployment

- **Public routes:** `/`, `/about`, `/contact`, `POST /contact` (rate-limited inquiry persistence), and `GET /media/{media}` (published or admin-authenticated). Public routes read **only** `published` snapshots.
- **Admin routes (`/dashboard`, `/admin/*`, `/settings/*`) & locale switch (`POST /locale`):** Admin and settings routes are protected server-side by `auth` and `verified` middleware (`DELETE /settings/profile` removed). Page previews render draft page content with published global settings; global settings have a separate preview route.
- **Styling & legacy isolation:** Public pages (`resources/js/pages/public/*`) opt out of `AppLayout` in `resources/js/app.tsx` and load `resources/css/public.css` scoped to `body.nv-public-body` / `.nv-public`, keeping admin Tailwind/shadcn styling (`resources/css/app.css`) completely isolated. Legacy jQuery DOM plugins (`coretemp`, `TweenMax`, `niceScroll`, broken `#contactform` AJAX) are replaced by native Inertia navigation and focused React components; `legacy/` remains reference-only.
- **Deployment:** PHP 8.4+ server, document root pointed to Laravel `public/`, HTTPS, writable storage, MySQL 8, environment secrets kept private. Laravel Boost/MCP remains strictly dev-only.
