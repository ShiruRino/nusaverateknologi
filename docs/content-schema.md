# Content Schema — Single Source of Truth

This document defines the JSON snapshot payloads, Section Builder registry, layout variants, validation rules, Global Settings structure, Inertia props, and admin form contracts for Nusavera CMS v1.

## 1. Page Content Envelope (`home`, `about`, `contact`)

Stored in `content_snapshots.content` for documents where `type = 'page'`:

```json
{
    "schema_version": 1,
    "seo": {
        "title": "Nusavera - Secure Digital Product Studio",
        "description": "Nusavera helps businesses build secure, scalable websites..."
    },
    "page_subtitle": "Nusavera",
    "sections": [
        {
            "id": "550e8400-e29b-41d4-a716-446655440000",
            "type": "hero_carousel",
            "layout": "legacy_split",
            "is_visible": true,
            "data": {}
        }
    ]
}
```

### Envelope & Section Rules

- `schema_version`: integer (`1`).
- `seo.title`: required string, max `160`.
- `seo.description`: required string, max `320`.
- `page_subtitle`: required string, max `80` (renders in the right vertical rail `.page-subtitle`, replacing `data-pagetitle`).
- `sections`: ordered array; **array position is the authoritative display order** (no `sort_order` field).
- Section envelope fields:
    - `id`: required UUID v4 string, unique within the document.
    - `type`: required string matching the Section Registry below.
    - `layout`: required string matching one of the allowed layout variants for that `type`.
    - `is_visible`: required boolean (locked `true` for protected essential sections).
    - `data`: required object validated per `type`.
- **Repeatable items** inside `data`: each item requires `id` (UUID v4, unique within the item array) and `is_active` (boolean). Ordering follows array position (no `sort_order`).

## 2. Page Placement & Essential Protection

| Page (`key`) | Protected Essential Section (cannot delete or hide) | Allowed Additional / Reusable Sections                                                                                                                           |
| ------------ | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `home`       | `hero_carousel` (exactly 1)                         | `services`, `work_process`, `tech_stack`, `portfolio_products`, `clients`, `advantages`, `cta`, `studio_intro`, `vision_mission`, `company_values`, `text_image` |
| `about`      | `about_hero` (exactly 1)                            | `studio_intro`, `vision_mission`, `company_values`, `services`, `work_process`, `tech_stack`, `portfolio_products`, `clients`, `advantages`, `cta`, `text_image` |
| `contact`    | `contact` (exactly 1)                               | `cta`, `text_image`                                                                                                                                              |

Essential sections (`hero_carousel`, `about_hero`, `contact`) may occur **once** on their respective page, cannot be removed, and must always keep `is_visible = true`.

## 3. Section Registry & Field Schemas

### 3.1 `hero_carousel` (Protected Essential on `home`)

- **Layouts:** `legacy_split` _(default — full-height split hero with decorative code status panel, slide controls, and dynamic slide switching)_, `centered_banner` _(proposed compact variant — centered text over dark backdrop without code status panel)_.
- **Fields (`data`):**
    - `slides`: required array (`min: 1`, `max: 6`). Item fields:
        - `id` (UUID), `is_active` (boolean; at least 1 active slide required).
        - `eyebrow`: required string, max `80`.
        - `title`: required string, max `120`.
        - `title_highlight`: nullable string, max `80` (highlighted `<span>` inside `<h1>`).
        - `subtitle`: required string, max `400`.
        - `background_media_id`: required integer (`exists:media,id`).
        - `background_alt`: required string, max `255`.
        - `primary_cta`: nullable object `{ "label": string(1..40), "url": safe_url }`.
        - `secondary_cta`: nullable object `{ "label": string(1..40), "url": safe_url }`.
    - `autoplay_ms`: integer `0..15000` (default `4500`; `0` disables autoplay).
    - `show_code_panel`: boolean (default `true`; decorative `.gd-hero-panel` toggle).
    - `location_badge_label`: nullable string, max `60` (legacy: `"Based In Indonesia"`).
    - `location_badge_url`: nullable `safe_url`, max `255` (legacy: Google Maps link).
    - `coordinate_lat`: optional nullable string, max `30` (renders primary latitude label inside `.hero-decor-numb` when the location badge is shown; public renderer defaults to `"-6.200000"` when omitted or `null`).
    - `coordinate_lng`: optional nullable string, max `30` (renders secondary longitude label inside `.hero-decor-numb` alongside `coordinate_lat`; public renderer defaults to `"106.816666"` when omitted or `null`).
    - `explore_label`: optional nullable string, max `60` (overrides the bottom hero `.start-btn` scroll/action label; public renderer defaults to `"Explore services"` when omitted or `null`).
    - `explore_url`: optional nullable `safe_url`, max `255` (overrides the bottom hero `.start-btn` target link/anchor; public renderer defaults to `"#services"` when omitted or `null`).

### 3.2 `services` (General)

- **Layouts:** `grid_3` _(default — 3-column dark cards with auto-numbering `01.`)_, `grid_2` _(proposed 2-column cards)_.
- **Fields (`data`):**
    - `title`: required string, max `80`.
    - `title_highlight`: nullable string, max `60`.
    - `description`: nullable string, max `300`.
    - `items`: required array (`min: 1`, `max: 12`). Item fields:
        - `id` (UUID), `is_active` (boolean).
        - `icon`: required icon key from curated allowlist (`lightbulb`, `code`, `smartphone`, `puzzle`, `chart_line`, `headset`, `shield`, `layers`, `database`, `globe`).
        - `title`: required string, max `100`.
        - `description`: required string, max `400`.

### 3.3 `work_process` (General)

- **Layouts:** `grid_3` _(default — 3-column numbered cards)_, `horizontal_steps` _(proposed linear step strip)_.
- **Fields (`data`):**
    - `title`: required string, max `80`.
    - `title_highlight`: nullable string, max `60`.
    - `description`: nullable string, max `300`.
    - `items`: required array (`min: 1`, `max: 10`). Item fields:
        - `id` (UUID), `is_active` (boolean).
        - `icon`: required icon key from curated allowlist (`search`, `pencil_ruler`, `laptop_code`, `shield_check`, `rocket`, `compass`, `wrench`, `check_circle`).
        - `title`: required string, max `100`.
        - `description`: required string, max `400`.

### 3.4 `tech_stack` (General)

- **Layouts:** `chip_wrap` _(default — centered flex wrap chips with alternating accents)_, `grid_compact` _(proposed uniform grid)_.
- **Fields (`data`):**
    - `title`: required string, max `80`.
    - `title_highlight`: nullable string, max `60`.
    - `description`: nullable string, max `300`.
    - `items`: required array (`min: 1`, `max: 40`). Item fields:
        - `id` (UUID), `is_active` (boolean).
        - `name`: required string, max `60`.
        - `icon_media_id`: required integer (`exists:media,id`; replaces external `skillicons.dev` hotlinks with centralized SVG/raster media).
        - `icon_alt`: required string, max `120`.

### 3.5 `portfolio_products` (General — Unified Portfolio & Flagship Products)

- **Layouts:** `two_col_cards` _(default — 2-column `.gd-case-card`)_, `three_col_cards` _(proposed 3-column compact grid)_.
- **Fields (`data`):**
    - `title`: required string, max `80` (legacy: `"Portfolio"`).
    - `title_highlight`: nullable string, max `60`.
    - `description`: nullable string, max `300`.
    - `subheading`: nullable string, max `80` (legacy: `"FLAGSHIP PRODUCTS"`).
    - `items`: required array (`min: 1`, `max: 16`). Item fields:
        - `id` (UUID), `is_active` (boolean).
        - `category`: required string, max `80`.
        - `title`: required string, max `100`.
        - `description`: required string, max `400`.
        - `thumbnail_media_id`: nullable integer (`exists:media,id`).
        - `thumbnail_alt`: nullable string, max `255` (required when `thumbnail_media_id` is present).
        - `url`: nullable `safe_url`.

### 3.6 `clients` (General — Default `is_visible: false` on Home)

- **Layouts:** `logo_grid_4` _(default — 4-column light-surface cards matching `#clients` CSS)_, `logo_grid_3` _(proposed 3-column cards)_.
- **Fields (`data`):**
    - `title`: required string, max `80`.
    - `title_highlight`: nullable string, max `60`.
    - `description`: nullable string, max `300`.
    - `items`: array (`min: 0`, `max: 24`; `min: 1` when section `is_visible = true`). Item fields:
        - `id` (UUID), `is_active` (boolean).
        - `name`: required string, max `80`.
        - `logo_media_id`: required integer (`exists:media,id`).
        - `logo_alt`: required string, max `120`.
        - `url`: nullable `safe_url`.

### 3.7 `advantages` (General — Why Nusavera)

- **Layouts:** `grid_3` _(default — 3-column text cards)_, `grid_2` _(proposed 2-column cards)_.
- **Fields (`data`):**
    - `title`: required string, max `80`.
    - `title_highlight`: nullable string, max `60`.
    - `description`: nullable string, max `300`.
    - `items`: required array (`min: 1`, `max: 12`). Item fields:
        - `id` (UUID), `is_active` (boolean).
        - `title`: required string, max `100`.
        - `description`: required string, max `400`.

### 3.8 `cta` (General — Allowed on Home, About, Contact)

- **Layouts:** `banner_left` _(default — `.gd-cta` left-aligned gradient banner)_, `banner_centered` _(proposed centered banner)_.
- **Fields (`data`):**
    - `heading`: required string, max `120`.
    - `description`: nullable string, max `400`.
    - `button_label`: required string, max `40`.
    - `button_url`: required `safe_url`.

### 3.9 `about_hero` (Protected Essential on `about`)

- **Layouts:** `fixed_right_split` _(default — legacy split-screen with fixed right visual column on desktop and banner on `<=1500px`)_, `top_banner` _(proposed full-width header banner)_.
- **Fields (`data`):**
    - `title`: required string, max `100` (supports line break or highlight span).
    - `subtitle`: required string, max `300`.
    - `background_media_id`: required integer (`exists:media,id`).
    - `background_alt`: required string, max `255`.

### 3.10 `studio_intro` (General — Legacy About `#sec1`)

- **Layouts:** `image_left_text_right` _(default — 5/7 split with framed legal/intro image)_, `text_left_image_right` _(proposed mirrored split)_.
- **Fields (`data`):**
    - `section_title`: required string, max `100`.
    - `section_title_highlight`: nullable string, max `60`.
    - `section_description`: nullable string, max `300`.
    - `intro_heading`: required string, max `80`.
    - `intro_highlight`: nullable string, max `60`.
    - `body_html`: required restricted rich text, max `5000` (paragraphs & inline emphasis).
    - `image_media_id`: required integer (`exists:media,id`).
    - `image_alt`: required string, max `255`.

### 3.11 `vision_mission` (General — Legacy About `#sec2`)

- **Layouts:** `two_col_equal` _(default — 2 equal-height cards)_, `stacked` _(proposed single-column stacked cards)_.
- **Fields (`data`):**
    - `title`: required string, max `80`.
    - `title_highlight`: nullable string, max `60`.
    - `description`: nullable string, max `300`.
    - `vision_title`: required string, max `60`.
    - `vision_icon`: required icon key (`eye`, `compass`, `sparkles`).
    - `vision_text`: required string, max `1000`.
    - `mission_title`: required string, max `60`.
    - `mission_icon`: required icon key (`bullseye`, `target`, `flag`, `check_circle`).
    - `mission_items`: required array (`min: 1`, `max: 10`). Item fields:
        - `id` (UUID), `is_active` (boolean).
        - `text_html`: required restricted rich text (inline only: `<strong>`, `<em>`), max `500`.

### 3.12 `company_values` (General — Legacy About `#sec3` SUPORTIF)

- **Layouts:** `list_left_photos_right` _(default — 7/5 split with value card and stacked photos)_, `list_only` _(proposed full-width card without side photos)_.
- **Fields (`data`):**
    - `title`: required string, max `80`.
    - `title_highlight`: nullable string, max `60`.
    - `description`: nullable string, max `300`.
    - `items`: required array (`min: 1`, `max: 12`). Item fields:
        - `id` (UUID), `is_active` (boolean).
        - `label`: required string, max `60`.
        - `description`: required string, max `300`.
    - `photos`: array (`min: 0`, `max: 4`). Item fields:
        - `id` (UUID), `is_active` (boolean).
        - `media_id`: required integer (`exists:media,id`).
        - `alt`: required string, max `255`.

### 3.13 `contact` (Protected Essential on `contact`)

- **Layouts:** `flip_card_with_map` _(default — 3D flip card over full-canvas Leaflet dark map)_, `split_card_and_map` _(proposed side-by-side info/form without 3D flip)_.
- **Fields (`data`):**
    - `front_title`: required string, max `80`.
    - `focus_label`: required string, max `40` (legacy: `"Focus"`).
    - `focus_text`: required string, max `200`.
    - `open_form_label`: required string, max `40` (legacy: `"Start a Project"`).
    - `form_title`: required string, max `80` (legacy: `"Project Inquiry"`).
    - `submit_label`: required string, max `40` (legacy: `"Send Message"`).
    - `form_note`: nullable string, max `240`.
    - `show_map`: boolean (default `true`).

_(Email, studio address, Google Maps URL, coordinates, map marker, and map popup text are read from Global Settings `site_settings` to avoid duplicating contact data.)_

### 3.14 `text_image` (General — Reusable Narrative Block for Home, About, Contact)

- **Layouts:** `image_left` _(default)_, `image_right`, `text_only`.
- **Fields (`data`):**
    - `heading`: required string, max `120`.
    - `heading_highlight`: nullable string, max `60`.
    - `body_html`: required restricted rich text, max `5000`.
    - `media_id`: nullable integer (`exists:media,id`; required unless `layout === 'text_only'`).
    - `media_alt`: nullable string, max `255` (required when `media_id` is present).
    - `cta`: nullable object `{ "label": string(1..40), "url": safe_url }`.

## 4. Global Settings Document (`site_settings`)

Stored in `content_snapshots.content` for `key = 'site_settings'` (`type = 'global_settings'`):

```json
{
    "schema_version": 1,
    "branding": {
        "site_name": "Nusavera Teknologi",
        "header_write_label": "01. Write",
        "header_cta_label": "Contact",
        "copyright_text": "© Nusavera 2026 / All rights reserved.",
        "logo_media_id": 1,
        "logo_alt": "Nusavera Teknologi"
    },
    "contact": {
        "email": "info@nusaverateknologi.com",
        "phone_or_whatsapp": null,
        "studio_address": "Jalan Raya Mabes Hankam Nomor 26, RT 002, RW 003, BAMBU APUS, CIPAYUNG, KOTA ADM. JAKARTA TIMUR, DKI JAKARTA 13890",
        "google_maps_url": "https://maps.app.goo.gl/c6nTBqaqK3DY4ss28"
    },
    "map": {
        "latitude": -6.3097693680230815,
        "longitude": 106.89909379934392,
        "zoom": 15,
        "popup_text": "Nusavera - Indonesia remote studio.",
        "marker_media_id": 2,
        "marker_alt": "Nusavera Studio Marker"
    },
    "social_links": [
        {
            "id": "660e8400-e29b-41d4-a716-446655440001",
            "platform": "linkedin",
            "label": "LinkedIn",
            "url": "https://linkedin.com",
            "is_active": false
        }
    ]
}
```

- **Navigation remains fixed in code:** `BERANDA` (`/`), `TENTANG KAMI` (`/about`), `KONTAK` (`/contact`).
- `social_links`: array (`max: 8`), `platform` enum (`linkedin`, `instagram`, `github`, `whatsapp`, `youtube`, `x`, `website`), `url` (`safe_url`), `is_active` (boolean). Legacy social links are seeded inactive (`is_active: false`) until official accounts are confirmed.
- `map.latitude`: numeric `-90..90`; `map.longitude`: numeric `-180..180`; `map.zoom`: integer `1..20`.

## 5. Validation, Media & Rich Text Security

- **Safe URL validation (`safe_url`):** Only allow relative paths starting with `/` (not `//`), `#section` anchors, `https://`, `http://`, or `mailto:`/`tel:` where contextually allowed. Reject ASCII control characters (`\x00-\x1F`, `\x7F`), `javascript:`, `data:`, `vbscript:`, and protocol-relative URLs.
- **UUID validation:** All section and repeatable item `id` values must pass `uuid` v4 validation and uniqueness checks per array.
- **Restricted rich text sanitization:**
    - Block fields (`body_html`): allow only `<p>`, `<br>`, `<strong>`, `<b>`, `<em>`, `<i>`, `<ul>`, `<ol>`, `<li>`, `<a href="...">` (sanitized `safe_url`, `rel="noopener noreferrer"` added on external links). Strip all `style`, `class`, `on*` event attributes, scripts, iframes, and raw HTML.
    - Inline fields (`text_html`): allow only `<strong>`, `<em>`.
- **Media integrity & protection:**
    - Accepted MIME types: `image/png`, `image/jpeg`, `image/webp`, `image/svg+xml` (max size enforced server-side, e.g. 5 MB).
    - **SVG uploads:** Must undergo strict server-side XML/SVG sanitization (reject `<script>`, `<foreignObject>`, external `<use>`/`href`, `on*` attributes, `javascript:` URIs) or rely on vetted built-in SVG assets.
    - **Unpublished media protection:** Store uploaded media on the private `local` disk (`storage/app/private/media/...`) and deliver via a Laravel media controller (`GET /media/{media}`):
        - Publicly accessible **only** if `media.id` exists in `content_snapshot_media` joined to a `published` snapshot.
        - Admin-authenticated requests may access any `media.id` (including draft-only and library uploads).
    - **Immutable files:** Uploads never overwrite existing files; updates select/upload a new `media_id`.
    - **Reference sync:** Every save/publish extracts all `*_media_id` keys recursively from the validated payload, verifies every ID exists in `media` (`lockForUpdate`) with an allowed disk/MIME/safe path and existing physical file, and syncs `content_snapshot_media` inside the same DB transaction.
- **Unverified legacy placeholders:** Initial development seeders import legacy copy/images (`info@nusaverateknologi.com`, Bambu Apus address, coordinates, `legalitas-nusavera.png`, `team/1..3.png`) marked in seed documentation as unverified placeholders to be replaced via Admin CMS before production launch.

## 6. Inertia Props & Admin Form Contracts

### Public & Preview Inertia Props

Shared globally on public and preview responses (never exposing admin-only draft data on public routes):

- `siteSettings`: resolved published `site_settings` payload (with resolved media URLs `/media/{id}`). On **Global Settings preview**, `siteSettings` uses the `draft` `site_settings` snapshot and `isPreview = true`.
- `page`: resolved `home`, `about`, or `contact` envelope (`seo`, `page_subtitle`, visible `sections` with inactive repeatable items filtered out and `*_media_id` enriched with `url` and `alt`).
- `isPreview`: boolean (`false` on `/`, `/about`, `/contact`; `true` on authenticated `/admin/pages/{key}/preview`).

### Admin Routes & Form Contracts

All `/admin/*` routes require `['auth', 'verified']` middleware and server-side authorization:

| Action / Endpoint                                                                      | Method             | Request Payload / Behavior                                                                                                                                                                                                           |
| -------------------------------------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /admin/pages/{key}/edit`                                                          | `GET`              | Read-only load returning `draft` snapshot (`concurrency_token`), `published` status metadata, `page.lifecycle_token`, and safe `mediaReferences` (zero DB writes on open).                                                           |
| `PUT /admin/pages/{key}/draft`                                                         | `PUT`              | Requires `concurrency_token` + `content`; validates full page envelope + 14 section schemas, sanitizes rich text/URLs, locks document/draft/media, verifies media availability, updates `draft`, syncs `content_snapshot_media`.     |
| `GET /admin/pages/{key}/preview`                                                       | `GET`              | Authenticated private preview (`Cache-Control: private, no-store`, `X-Robots-Tag: noindex, nofollow`) rendering existing public React page from persisted `draft` page + `published` `site_settings` (never falls back to fixtures). |
| `POST /admin/pages/{key}/publish`                                                      | `POST`             | Requires `concurrency_token` + `lifecycle_token`; atomic transaction validating persisted `draft` (`validateForPublish`) + media availability, updating/creating `published`, syncing `published` pivot, handling safe no-op.        |
| `POST /admin/pages/{key}/discard`                                                      | `POST`             | Requires `concurrency_token` + `lifecycle_token`; atomic transaction overwriting `draft.content` from `published.content` (`published` metadata/pivots untouched) and re-syncing `draft` media pivot without deleting files.         |
| `GET /admin/settings/edit` / `PUT .../draft` / `POST .../publish` / `POST .../discard` | `GET`/`PUT`/`POST` | Same draft/publish/discard contract for `site_settings` (`NSV-05`), plus isolated settings preview route.                                                                                                                            |
| `POST /admin/media` / `DELETE /admin/media/{media}`                                    | `POST`/`DELETE`    | Upload validated/sanitized media to private disk; delete blocked (`409 Conflict` / validation error) if referenced in `content_snapshot_media`.                                                                                      |
| `POST /contact` (public)                                                               | `POST`             | Rate-limited FormRequest validating `name` (`max:100`), `email` (`email`, `max:255`), `message` (`max:5000`); inserts `contact_inquiries` (`status = 'new'`).                                                                        |
| `GET /admin/inquiries` / `PATCH /admin/inquiries/{inquiry}`                            | `GET`/`PATCH`      | Lists inquiries with filter/pagination; updates `status` (`new`, `read`, `contacted`, `archived`).                                                                                                                                   |
