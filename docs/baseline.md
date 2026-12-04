# Baseline — 4 December 2026

## Existing repository

- `https://github.com/ShiruRino/nusaverateknologi`.
- Branch state: `feat/cms-development` (legacy base commit `95bc157`; integrated starter working tree pending approved baseline commit and push).
- Original HTML/CSS/JS/jQuery website preserved under `legacy/` (Home, About, Contact); full content/asset audit still open.

## Local environment & integrated baseline

| Component         | Observed                                                                             |
| ----------------- | ------------------------------------------------------------------------------------ |
| PHP               | 8.4 (`8.4.28` CLI NTS); platform requirements verified                               |
| Composer          | 2.8.3; lockfile dependencies installed                                               |
| Node / npm        | 24.20.0 / 11.19.0                                                                    |
| Local database    | MySQL 8.0.30 (`nusavera_cms`); 5 initial migrations applied (10 tables)              |
| Automated test DB | SQLite in-memory (`phpunit.xml`)                                                     |
| Laravel / Fortify | Laravel 13.45.0 / Fortify 1.44.0 (public registration disabled backend & frontend)   |
| Frontend stack    | React 19 (`19.3.1`), Inertia 3 (`3.11.0`), TypeScript (`5.9.3`), Tailwind CSS 4      |
| shadcn/ui         | `components.json` and `resources/js/components/ui` present                           |
| Laravel Boost     | 2.11.1; 8 project skills (including `karpathy-guidelines`); MCP verified via AGY/Zed |

## Verified checks (NSV-01 foundation)

- Admin provisioning: interactive `AdminSeeder` created first local admin; `DatabaseSeeder` no longer seeds demo accounts; manual admin login verified.
- Tests: `RegistrationTest` (2 passed, 4 assertions); full suite (42 passed, 147 assertions).
- Build & CI: production frontend build passed; `composer ci:check` passed (Oxfmt 78 files, Oxlint 63 files with 0 warnings/errors, TypeScript 0 errors, Laravel Pint 56 files, PHPStan/Larastan 40 files; `legacy/` excluded per config).
- MCP: `application-info` resource, `get-absolute-url`, and `database-connections` verified live.

Pending / unverified: baseline commit and push on `feat/cms-development` (awaiting explicit approval), runtime global plugins verification (non-blocker), self-service account deletion removal (NSV-03), production email delivery, cPanel deployment compatibility, and final ERD/CMS content schema. Do not transfer local credentials or test data to production.
