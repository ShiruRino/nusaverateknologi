# Scope — Nusavera CMS v1

## Approved direction

Structured Section Builder CMS (not a full visual website builder) for three fixed public pages (`home`, `about`, `contact`) and fixed public navigation (`/`, `/about`, `/contact`). Keep legacy public design with approved refinements. Custom admin built with Tailwind CSS and shadcn/ui. One admin role, developer-provisioned locally; no public registration. Hybrid snapshot workflow: one `draft` and one `published` snapshot per document, authenticated private preview, explicit publish, and discard draft. Contact inquiries stored in DB only. Basic SEO metadata per page; advanced SEO/sitemap deferred. No SSR initially.

| Module          | Approved Scope                                                                                                                                                                                                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home            | Dynamic `hero_carousel` (essential, protected), `services`, `work_process`, `tech_stack`, unified `portfolio_products` (optional thumbnail/URL), `clients` (hidden by default), `advantages`, `cta`, plus general reusable sections (`studio_intro`, `vision_mission`, `company_values`, `text_image`). |
| About           | `about_hero` (essential, protected), `studio_intro`, `vision_mission`, `company_values`, plus general reusable sections (`services`, `work_process`, `tech_stack`, `portfolio_products`, `clients`, `advantages`, `cta`, `text_image`).                                                                 |
| Contact         | Core `contact` card & interactive map (essential, protected; inquiry form with `name`, `email`, `message`), plus optional `cta` and `text_image`.                                                                                                                                                       |
| Global Settings | Editable `site_settings` document (`branding`, `contact`, `map`, `social_links`) with draft/preview/publish and fixed navigation routes.                                                                                                                                                                |
| Admin           | Login/logout, dashboard, Section Builder page editor (add, delete, reorder, show/hide, layout variants, repeatable item CRUD/order/visibility), centralized Media Library, inquiry inbox (`new`, `read`, `contacted`, `archived`), global settings, own account.                                        |

Legacy content serves as initial development data; unverified placeholders (contact info, coordinates, legal/team images) are explicitly flagged for replacement prior to launch. Full section & field rules live in [content-schema.md](content-schema.md).

## Excluded

Arbitrary visual page builder, dynamic page creation, custom HTML/CSS/JS injection, blog, separate portfolio page, multi-role RBAC, public registration, self-service account deletion (to be disabled in NSV-03), SMTP email notifications, CRM, visitor analytics, advanced SEO, revision history, multilingual support, standalone REST API.

## Acceptance

Three responsive public pages preserve Nusavera branding; data flows from `published` snapshots via Laravel/Inertia; admin auth enforced server-side; drafts invisible publicly; page preview pairs draft page with published global settings; global settings have separate preview; publish and draft saves execute atomically; unpublished media protected; contact inquiries persisted securely; tests, lint, type-check, and build pass; cPanel compatibility and staging/rollback validated before release.
