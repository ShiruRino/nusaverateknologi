# Roadmap

| Phase   | Scope                                                                                                                                                                                       | Status                               |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| NSV-00  | Brainstorming, environment, legacy audit (`NSV-00A`), ERD/data model (`NSV-00B`), and content schema (`NSV-00C`)                                                                            | Complete                             |
| NSV-01  | Complete starter verification, safe repo integration, user-led DB config/migration, admin provisioning, auth smoke test, CI check                                                           | Complete (baseline commit `2c8e8a3`) |
| NSV-02  | **Public Website Slicing & Migration**: `NSV-02A` Public Layout & Legacy Slicing, `NSV-02B` Three Public Pages, `NSV-02C` Visual Parity, `NSV-02D` Animation Parity                         | Complete (commit `4d8dd3a`)          |
| NSV-03A | **Admin Design System & UI Foundation**: Nusavera light/dark tokens, reusable collapsible sidebar/topbar layout, CMS Dashboard, 8 protected `/admin/*` shells & tests                       | Complete (commit `c3f596a`)          |
| NSV-03B | **Admin Authentication, Localization & Foundation Hardening**: branded auth/settings, self-service account deletion disabled, bilingual `id`/`en` admin UI, real skeleton loading, favicons | Complete (pending user review)       |
| NSV-04  | CMS database schema, centralized Media Library, Section Builder editor, draft/preview/publish, and public snapshot integration                                                              | Next (awaiting user approval)        |
| NSV-05  | Contact inquiry inbox (`new`/`read`/`contacted`/`archived`) and Global Settings (`site_settings`) editor/preview/publish                                                                    | Pending                              |
| NSV-06  | Automated tests, security/sanitization audits, accessibility, responsive, and performance verification                                                                                      | Pending                              |
| NSV-07  | Hosting/cPanel verification, email/runtime checks, staging, UAT, backup/rollback, authorized PR/merge                                                                                       | Pending                              |

No phase starts automatically. Confirm scope and completion gate before each implementation batch. Update [checkpoint.md](checkpoint.md) and [changelog.md](changelog.md) rather than generating per-batch handoff files.
