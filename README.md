# Nusavera CMS

Modernization of the existing Nusavera company profile into a structured CMS. Public Home, About and Contact retain existing branding with limited improvements. Laravel 13, Inertia 3, React 19, TypeScript, Tailwind CSS 4 and shadcn/ui; local MySQL (`nusavera_cms`); cPanel deployment planned (compatibility not yet verified).

Development branch: `feat/cms-development`. NSV-01 foundation implementation is complete (baseline commit and push still pending explicit approval). Next step is finalizing the ERD, data model, and CMS content schema before feature implementation. See [checkpoint](docs/checkpoint.md) before changes.

Local verification & development commands: `composer install`, `npm ci`, `php artisan db:seed --class=AdminSeeder` (interactive local admin provisioning), `composer ci:check`, `npm run build`, and `php artisan serve` / `npm run dev` in separate terminals as needed. Keep `.env` private and never commit secrets or demo credentials. See [database learning plan](docs/database.md).

Project instructions: `.ai/guidelines/nusavera.md` is the canonical custom source. Laravel Boost generates agent guidelines including `AGENTS.md` and project skills under `.agents/skills` (including `karpathy-guidelines`). See [architecture](docs/architecture.md), [scope](docs/scope.md), [baseline](docs/baseline.md), [roadmap](docs/roadmap.md), and [changelog](docs/changelog.md).
