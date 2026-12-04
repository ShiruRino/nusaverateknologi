# Scope — Nusavera CMS v1

## Approved direction

Structured CMS, three fixed public pages, limited ordering and visibility of supported sections. Keep public design with minor improvements. Custom admin built with Tailwind and shadcn/ui. One admin role, initial account provisioned by developer; no public registration. One draft and one published version per page; authenticated preview; explicit publish. Contact inquiries stored in DB only. Basic metadata foundations; advanced SEO and sitemap implementation deferred. No SSR initially.

| Module  | Content                                                                                                                 |
| ------- | ----------------------------------------------------------------------------------------------------------------------- |
| Home    | Hero, services, work process, technologies, portfolio showcase, flagship products, advantages, CTA                      |
| About   | Hero, introduction, legal image, vision/mission, SUPORTIF values                                                        |
| Contact | Contact details, location link, social links and inquiry form                                                           |
| Admin   | Login/logout, dashboard, content editing, section ordering/visibility, media, inquiry inbox, site settings, own account |

Repeated items support create/edit/delete/reorder/visibility within the page draft. Section controls limited to known types, essential sections protected. Media upload and alt text; deletion blocked while referenced. Inquiry statuses proposed: new, read, contacted, archived. Confirm actual legacy content during audit.

## Excluded

Blog, separate portfolio page, arbitrary page/section builder, complex roles, public registration, SMTP notifications, CRM, visitor analytics, advanced SEO, full revision history, multilingual support, REST API unless separately approved. Existing starter authentication extras (2FA, passkeys, reset, verification, account deletion) require explicit scope review; do not accidentally expose registration or self-deletion. No production operations in current phase.

## Acceptance

Three responsive pages preserve branding; data flows through Laravel/Inertia; admin auth enforced server-side; saved draft invisible publicly, preview accurate, publish updates without rebuilding; media integrity and contact persistence verified; tests/build pass or limitations documented; cPanel compatibility and staging/rollback validated before release.
