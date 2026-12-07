# Roadmap

| Phase  | Scope                                                                                                                               | Status                                               |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| NSV-00 | Brainstorming, environment, legacy audit (`NSV-00A`), ERD/data model (`NSV-00B`), and content schema (`NSV-00C`)                    | Complete                                             |
| NSV-01 | Complete starter verification, safe repo integration, user-led DB config/migration, admin provisioning, auth smoke test, CI check   | Complete (baseline commit `2c8e8a3`)                 |
| NSV-02 | **Public Website Slicing & Migration**: `NSV-02A` Public Layout & Legacy Slicing, `NSV-02B` Three Public Pages & Interactive Parity | Complete (pending browser visual QA / commit review) |
| NSV-03 | Admin foundation, custom Tailwind/shadcn layout, and auth hardening (disable self-service account deletion)                         | Next                                                 |
| NSV-04 | CMS database schema, centralized Media Library, Section Builder editor, draft/preview/publish, and public snapshot integration      | Pending                                              |
| NSV-05 | Contact inquiry inbox (`new`/`read`/`contacted`/`archived`) and Global Settings (`site_settings`) editor/preview/publish            | Pending                                              |
| NSV-06 | Automated tests, security/sanitization audits, accessibility, responsive, and performance verification                              | Pending                                              |
| NSV-07 | Hosting/cPanel verification, email/runtime checks, staging, UAT, backup/rollback, authorized PR/merge                               | Pending                                              |

No phase starts automatically. Confirm scope and completion gate before each implementation batch. Update [checkpoint.md](checkpoint.md) and [changelog.md](changelog.md) rather than generating per-batch handoff files.
