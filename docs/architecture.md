# Architecture

## Decision

Modern monolith: one Laravel application, one React/TypeScript frontend with separate public/admin layouts, Inertia page props and forms, Laravel routes and Fortify session auth. No separate API application, React Router, Sanctum or TanStack Query required for this scope. Vite build via starter's scripts; no Node runtime at hosting if SSR disabled. Keep lockfiles and recheck actual installed versions.

```mermaid
flowchart TD
    P[Public React pages] --> I[Inertia]
    A[Admin React pages] --> I
    I --> L[Laravel routes, controllers, validation, auth]
    L --> D[(MySQL)]
    L --> S[Media storage]
```

## Proposed organization

Use starter conventions: `app/`, `routes/web.php`, `database/`, `resources/js/pages/`, `resources/js/components/`, `resources/js/layouts/`, `public/`, `tests/`. Keep legacy source in `legacy/` during migration. Preserve original Git repository. Do not copy temporary `.git`, secrets, vendor, node_modules or generated builds; install dependencies from lockfiles after integration. Inspect collisions first.

Public routes `/`, `/about`, `/contact` (retain old URL compatibility where needed). Admin route group `/admin` and auth entry points to be finalized. Use Laravel auth middleware and CSRF. Inertia props contain only authorized fields. Reuse public components for authenticated draft preview; avoid serving private data via public responses. Do not pass unpublished media publicly without a deliberate access design.

Public CSS must not leak into admin or vice versa; audit old plugins and retain visuals rather than importing all legacy scripts wholesale. Build and test with actual scripts. Deployment: PHP 8.4+ compatible server, document root limited to Laravel `public`, HTTPS, writable storage, MySQL, environment secrets, backup and rollback. cPanel capabilities not verified. Laravel Boost and dev tooling must not be exposed in production.
