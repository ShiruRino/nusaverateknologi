# Database — design and guided learning

Local MySQL 8.0.30 (`nusavera_cms`): `.env` configuration, Laravel-to-MySQL connection, initial 5 migrations (10 tables), interactive `AdminSeeder` provisioning, demo seeder removal from `DatabaseSeeder`, and manual admin login are complete. Automated tests run against isolated SQLite in-memory (`phpunit.xml`), never `nusavera_cms`. Production database remains separate and out of scope until explicit approval.

## Learning & foundation status

1. `.env`, host/port/name/user, `APP_KEY`, and local MySQL connection verified.
2. Initial 5 default migrations inspected and applied (`users`, `cache`, `jobs`, `passkeys`, `two_factor` columns — 10 tables total).
3. Interactive `AdminSeeder` implemented and verified for local admin provisioning; `DatabaseSeeder` no longer seeds demo accounts.
4. Fortify session auth verified via manual admin login; public registration disabled on backend and frontend. Self-service account deletion remains to be disabled in NSV-03.

Respect the learning boundary for new schema work: explain commands and expected results before database writes, and never run destructive resets (`migrate:fresh`, `db:wipe`) or target central/production databases without explicit approval.

## Conceptual entities (not final ERD)

- `users`, `sessions`: starter auth schema, inspect actual migrations first.
- `pages`, `page_sections`, `page_publications`: fixed Home/About/Contact, section ordering, visibility, published snapshot.
- Draft structured content: `hero_slides`, `services`, `work_processes`, `technologies`, `products`, `portfolios`, `company_profiles`, `company_values`, `company_advantages`.
- `media`, `contact_inquiries`, `site_settings`.

Proposed hybrid page snapshot design: editable draft tables, one published snapshot per page, atomic publish transaction; discard reconstructs draft; referenced media protected; global settings need consistent publishing semantics. **Next step before CMS feature implementation:** finalize the ERD, data model, and CMS content schema (including fields, indexes, relationships, constraints, and media references) after completing the `legacy/` audit. No final CMS schema or migration code yet.
