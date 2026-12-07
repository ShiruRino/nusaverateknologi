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

## Routes, Isolation & Deployment

- **Public routes:** `/`, `/about`, `/contact`, `POST /contact` (rate-limited inquiry persistence), and `GET /media/{media}` (published or admin-authenticated). Public routes read **only** `published` snapshots.
- **Admin routes (`/admin/*`):** Protected server-side by `auth` and `verified` middleware. Page previews render draft page content with published global settings; global settings have a separate preview route.
- **Styling & legacy isolation:** Keep legacy public styling isolated from admin Tailwind/shadcn CSS; replace jQuery DOM plugins (`coretemp`, `TweenMax`, `niceScroll`, broken `#contactform` AJAX) with native Inertia navigation and focused React components. Keep `legacy/` only as migration reference.
- **Deployment:** PHP 8.4+ server, document root pointed to Laravel `public/`, HTTPS, writable storage, MySQL 8, environment secrets kept private. Laravel Boost/MCP remains strictly dev-only.
