# Database — Final ERD & Architecture

Local MySQL 8.0.30 (`nusavera_cms`) serves development; automated tests run against isolated SQLite in-memory (`phpunit.xml`, `foreign_key_constraints = true`). Five CMS tables extend the existing starter auth schema (`users` and `sessions` reused; no separate admin/role tables).

## Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o{ content_snapshots : "updated_by (nullable)"
    content_documents ||--o{ content_snapshots : "has up to 2 (draft/published)"
    content_snapshots ||--o{ content_snapshot_media : "references"
    media ||--o{ content_snapshot_media : "referenced by"

    users {
        bigint id PK
        string name
        string email UK
        timestamp email_verified_at
        string password
        timestamp created_at
        timestamp updated_at
    }

    content_documents {
        bigint id PK
        string key UK
        string type
        timestamp created_at
        timestamp updated_at
    }

    content_snapshots {
        bigint id PK
        bigint document_id FK
        string state
        json content
        bigint updated_by FK
        timestamp published_at
        timestamp created_at
        timestamp updated_at
    }

    media {
        bigint id PK
        string disk
        string path
        string original_name
        string mime_type
        bigint size
        string alt_text
        timestamp created_at
        timestamp updated_at
    }

    content_snapshot_media {
        bigint snapshot_id PK,FK
        bigint media_id PK,FK
    }

    contact_inquiries {
        bigint id PK
        string name
        string email
        text message
        string status
        timestamp created_at
        timestamp updated_at
    }
```

## Cardinality

- `content_documents` -> `content_snapshots`: **1 to 0..2** (at most one `draft` and one `published` snapshot per document, enforced by `UNIQUE(document_id, state)`).
- `users` -> `content_snapshots`: **1 to 0..N** (nullable `updated_by` tracks last admin editor).
- `content_snapshots` <-> `media`: **M to N** via `content_snapshot_media` (`PK(snapshot_id, media_id)`).
- `contact_inquiries`: standalone table (**0** foreign keys).

## Data Dictionary & Constraints

### 1. `content_documents`

Fixed registry of CMS-managed documents; no dynamic document creation by users.

| Column       | Type              | Null | Default | Constraints / Notes                                               |
| ------------ | ----------------- | ---- | ------- | ----------------------------------------------------------------- |
| `id`         | `BIGINT UNSIGNED` | No   | Auto    | Primary key                                                       |
| `key`        | `VARCHAR(50)`     | No   | —       | `UNIQUE`; fixed keys: `home`, `about`, `contact`, `site_settings` |
| `type`       | `VARCHAR(30)`     | No   | —       | Indexed; allowed values: `page`, `global_settings`                |
| `created_at` | `TIMESTAMP`       | Yes  | —       | Laravel timestamps                                                |
| `updated_at` | `TIMESTAMP`       | Yes  | —       | Laravel timestamps                                                |

### 2. `content_snapshots`

Stores isolated `draft` and `published` JSON payloads per document.

| Column         | Type              | Null | Default | Constraints / Notes                                                   |
| -------------- | ----------------- | ---- | ------- | --------------------------------------------------------------------- |
| `id`           | `BIGINT UNSIGNED` | No   | Auto    | Primary key                                                           |
| `document_id`  | `BIGINT UNSIGNED` | No   | —       | `FK -> content_documents(id)` `ON DELETE RESTRICT`                    |
| `state`        | `VARCHAR(20)`     | No   | —       | Allowed values: `draft`, `published`; `UNIQUE(document_id, state)`    |
| `content`      | `JSON`            | No   | —       | Structured JSON envelope (see [content-schema.md](content-schema.md)) |
| `updated_by`   | `BIGINT UNSIGNED` | Yes  | `NULL`  | `FK -> users(id)` `ON DELETE SET NULL`                                |
| `published_at` | `TIMESTAMP`       | Yes  | `NULL`  | Set on publish; `NULL` on draft snapshots                             |
| `created_at`   | `TIMESTAMP`       | Yes  | —       | Laravel timestamps                                                    |
| `updated_at`   | `TIMESTAMP`       | Yes  | —       | Laravel timestamps                                                    |

### 3. `media`

Centralized immutable media metadata. Replacing an asset creates a new `media` row rather than overwriting files in place.

| Column          | Type              | Null | Default | Constraints / Notes                                                            |
| --------------- | ----------------- | ---- | ------- | ------------------------------------------------------------------------------ |
| `id`            | `BIGINT UNSIGNED` | No   | Auto    | Primary key                                                                    |
| `disk`          | `VARCHAR(30)`     | No   | —       | Storage disk name; `UNIQUE(disk, path)`                                        |
| `path`          | `VARCHAR(255)`    | No   | —       | Relative path on disk; `UNIQUE(disk, path)`                                    |
| `original_name` | `VARCHAR(255)`    | No   | —       | Original uploaded filename (sanitized)                                         |
| `mime_type`     | `VARCHAR(100)`    | No   | —       | Validated MIME type (`image/png`, `image/jpeg`, `image/webp`, `image/svg+xml`) |
| `size`          | `BIGINT UNSIGNED` | No   | —       | File size in bytes                                                             |
| `alt_text`      | `VARCHAR(255)`    | No   | —       | Default library alt text (per-usage alt override lives in snapshot JSON)       |
| `created_at`    | `TIMESTAMP`       | Yes  | —       | Laravel timestamps                                                             |
| `updated_at`    | `TIMESTAMP`       | Yes  | —       | Laravel timestamps                                                             |

### 4. `content_snapshot_media`

Referential integrity pivot tracking every `media_id` referenced inside a snapshot's JSON payload.

| Column        | Type              | Null | Default | Constraints / Notes                                                            |
| ------------- | ----------------- | ---- | ------- | ------------------------------------------------------------------------------ |
| `snapshot_id` | `BIGINT UNSIGNED` | No   | —       | `PK(snapshot_id, media_id)`, `FK -> content_snapshots(id)` `ON DELETE CASCADE` |
| `media_id`    | `BIGINT UNSIGNED` | No   | —       | `PK(snapshot_id, media_id)`, `FK -> media(id)` `ON DELETE RESTRICT`            |

### 5. `contact_inquiries`

Stores public project inquiry submissions (database-only; no SMTP requirement in v1).

| Column       | Type              | Null | Default | Constraints / Notes                                             |
| ------------ | ----------------- | ---- | ------- | --------------------------------------------------------------- |
| `id`         | `BIGINT UNSIGNED` | No   | Auto    | Primary key                                                     |
| `name`       | `VARCHAR(100)`    | No   | —       | Required sender name                                            |
| `email`      | `VARCHAR(255)`    | No   | —       | Required valid email                                            |
| `message`    | `TEXT`            | No   | —       | Required project inquiry message                                |
| `status`     | `VARCHAR(20)`     | No   | `'new'` | Indexed; allowed values: `new`, `read`, `contacted`, `archived` |
| `created_at` | `TIMESTAMP`       | Yes  | —       | Laravel timestamps                                              |
| `updated_at` | `TIMESTAMP`       | Yes  | —       | Laravel timestamps                                              |

## Transaction, Concurrency & Compatibility Rules

1. **Atomic Save & Publish:** Draft saves, discard-draft resets, and publishes execute inside a database transaction (`DB::transaction`) acquiring a row lock (`lockForUpdate()`) on the target `content_documents` row and validating/locking referenced `media` rows before syncing `content_snapshot_media`.
2. **Media Deletion Protection:** Before deleting a `media` record (and after removing any unreferenced file only after DB commit), the backend verifies no `content_snapshot_media` row references it; `ON DELETE RESTRICT` enforces integrity at the DB layer.
3. **MySQL 8.0 & SQLite Testing Compatibility:** Avoid DB-specific enum DDL (`ENUM(...)` vs `VARCHAR` + application validation) and JSON functional virtual indexes; keep standard `json()`, `unsignedBigInteger` foreign keys, and composite primary keys compatible with both MySQL 8.0 and SQLite (`DB_FOREIGN_KEYS=true`).
4. **Application-Layer State & Seeding Rules (Implemented in `NSV-04A`):**
    - `ContentSnapshot` enforces `state IN ('draft', 'published')` in its `saving` model hook (`ContentSnapshot::ALLOWED_STATES`), complementing `UNIQUE(document_id, state)`.
    - `AppServiceProvider` configures `Date::use(CarbonImmutable::class)`, so `datetime` casts (including `ContentSnapshot::$published_at`) hydrate as `CarbonImmutable`.
    - `CmsContentSeeder` copies the 27 verified initial public assets to private disk `local` (`storage/app/private/media/seed/...`), creates the 4 fixed `content_documents` plus initial `published` and `draft` snapshots inside `DB::transaction`, and syncs `content_snapshot_media` idempotently without overwriting admin-edited rows.
