<?php

namespace App\Services;

use App\Exceptions\PublishedContentUnavailableException;
use App\Models\ContentDocument;
use App\Models\ContentSnapshot;
use App\Models\Media;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Throwable;

class PageContentSnapshotService
{
    public function __construct(
        private readonly PageContentValidator $validator,
        private readonly PublicContentResolver $publicContentResolver,
    ) {}

    /**
     * Build database-backed lifecycle summaries for the three fixed CMS pages.
     *
     * @return list<array{
     *     key: string,
     *     title: string,
     *     path: string,
     *     essential_section: string,
     *     summary: string,
     *     has_document: bool,
     *     has_draft: bool,
     *     is_published: bool,
     *     has_unpublished_changes: bool,
     *     draft_section_count: int,
     *     draft_visible_section_count: int,
     *     published_section_count: int,
     *     draft_updated_at: string|null,
     *     draft_updated_by: string|null,
     *     published_at: string|null,
     *     published_updated_at: string|null,
     *     published_updated_by: string|null
     * }>
     */
    public function managedPagesSummary(): array
    {
        $documentsByKey = ContentDocument::query()
            ->where('type', ContentDocument::TYPE_PAGE)
            ->whereIn('key', ContentDocument::PAGE_KEYS)
            ->with([
                'draftSnapshot.updater:id,name',
                'publishedSnapshot.updater:id,name',
            ])
            ->get()
            ->keyBy('key');

        $pages = [];

        foreach ($this->fixedPagesMetadata() as $metadata) {
            /** @var ContentDocument|null $document */
            $document = $documentsByKey->get($metadata['key']);
            $draft = $document?->draftSnapshot;
            $published = $document?->publishedSnapshot;

            $draftCounts = $this->countSections($draft?->content);
            $publishedCounts = $this->countSections($published?->content);

            $pages[] = [
                'key' => $metadata['key'],
                'title' => $metadata['title'],
                'path' => $metadata['path'],
                'essential_section' => $metadata['essential_section'],
                'summary' => $metadata['summary'],
                'has_document' => $document !== null,
                'has_draft' => $draft !== null,
                'is_published' => $published !== null,
                'has_unpublished_changes' => $this->hasUnpublishedChanges(
                    $draft,
                    $published,
                ),
                'draft_section_count' => $draftCounts['total'],
                'draft_visible_section_count' => $draftCounts['visible'],
                'published_section_count' => $publishedCounts['total'],
                'draft_updated_at' => $draft?->updated_at?->toIso8601String(),
                'draft_updated_by' => $draft?->updater?->name,
                'published_at' => $published?->published_at?->toIso8601String(),
                'published_updated_at' => $published?->updated_at?->toIso8601String(),
                'published_updated_by' => $published?->updater?->name,
            ];
        }

        return $pages;
    }

    /**
     * Fixed CMS v1 public pages metadata ordered for admin display.
     *
     * @return list<array{
     *     key: string,
     *     title: string,
     *     path: string,
     *     essential_section: string,
     *     summary: string
     * }>
     */
    public function fixedPagesMetadata(): array
    {
        return [
            [
                'key' => ContentDocument::KEY_HOME,
                'title' => 'Home',
                'path' => '/',
                'essential_section' => 'hero_carousel',
                'summary' => 'Hero carousel, services, work process, tech stack, portfolio & flagship products, advantages, and call to action.',
            ],
            [
                'key' => ContentDocument::KEY_ABOUT,
                'title' => 'About',
                'path' => '/about',
                'essential_section' => 'about_hero',
                'summary' => 'About hero, studio introduction, vision & mission, and company values.',
            ],
            [
                'key' => ContentDocument::KEY_CONTACT,
                'title' => 'Contact',
                'path' => '/contact',
                'essential_section' => 'contact',
                'summary' => 'Core contact details, interactive Leaflet map, and inquiry submission card.',
            ],
        ];
    }

    public function isManageablePageKey(string $key): bool
    {
        return in_array($key, ContentDocument::PAGE_KEYS, true);
    }

    /**
     * @return array{
     *     key: string,
     *     title: string,
     *     path: string,
     *     essential_section: string,
     *     summary: string
     * }|null
     */
    public function pageMetadata(string $key): ?array
    {
        foreach ($this->fixedPagesMetadata() as $item) {
            if ($item['key'] === $key) {
                return $item;
            }
        }

        return null;
    }

    /**
     * Compute a deterministic concurrency token for optimistic locking on draft saves.
     */
    public function computeConcurrencyToken(ContentSnapshot $draft): string
    {
        $payload = [
            'id' => $draft->id,
            'updated_at' => $draft->updated_at?->format('Y-m-d H:i:s.u'),
            'updated_by' => $draft->updated_by,
            'content' => $this->normalizeForComparison($draft->content),
        ];

        return hash(
            'sha256',
            json_encode(
                $payload,
                JSON_UNESCAPED_UNICODE |
                    JSON_UNESCAPED_SLASHES |
                    JSON_THROW_ON_ERROR,
            ),
        );
    }

    /**
     * Compute a deterministic lifecycle concurrency token combining both draft and
     * published snapshot identity, timestamps, actors, and canonical content.
     */
    public function computeLifecycleToken(
        ContentSnapshot $draft,
        ?ContentSnapshot $published,
    ): string {
        $payload = [
            'draft' => $this->computeConcurrencyToken($draft),
            'published' => $published !== null
                ? [
                    'id' => $published->id,
                    'published_at' => $published->published_at?->format(
                        'Y-m-d H:i:s.u',
                    ),
                    'updated_at' => $published->updated_at?->format(
                        'Y-m-d H:i:s.u',
                    ),
                    'updated_by' => $published->updated_by,
                    'content' => $this->normalizeForComparison(
                        $published->content,
                    ),
                ]
                : null,
        ];

        return hash(
            'sha256',
            json_encode(
                $payload,
                JSON_UNESCAPED_UNICODE |
                    JSON_UNESCAPED_SLASHES |
                    JSON_THROW_ON_ERROR,
            ),
        );
    }

    /**
     * Atomically validate, sanitize, lock, persist, and synchronize media references for a page draft.
     *
     * Lock ordering:
     * 1. Parent content_documents row (forUpdate)
     * 2. Target draft content_snapshots row (forUpdate)
     * 3. Referenced media rows ordered ascending by id (forUpdate)
     *
     * @param  array<array-key, mixed>  $rawContent
     *
     * @throws ValidationException
     */
    public function saveDraft(
        string $pageKey,
        array $rawContent,
        string $concurrencyToken,
        User $actor,
    ): ContentSnapshot {
        abort_unless($this->isManageablePageKey($pageKey), 404);

        return DB::transaction(function () use (
            $pageKey,
            $rawContent,
            $concurrencyToken,
            $actor,
        ): ContentSnapshot {
            $document = ContentDocument::query()
                ->where('key', $pageKey)
                ->where('type', ContentDocument::TYPE_PAGE)
                ->lockForUpdate()
                ->first();

            abort_if($document === null, 404);

            $draft = ContentSnapshot::query()
                ->where('document_id', $document->id)
                ->where('state', ContentSnapshot::STATE_DRAFT)
                ->lockForUpdate()
                ->first();

            abort_if($draft === null, 404);

            if (
                ! hash_equals(
                    $this->computeConcurrencyToken($draft),
                    $concurrencyToken,
                )
            ) {
                throw ValidationException::withMessages([
                    'concurrency_token' => __(
                        'The draft has been updated in another session. Reload the latest draft before saving.',
                    ),
                ]);
            }

            $sanitizedContent = $this->validator->validateAndSanitize(
                $pageKey,
                $rawContent,
            );

            $mediaIds = $this->extractMediaIds($sanitizedContent);
            sort($mediaIds, SORT_NUMERIC);

            $this->lockAndVerifyMediaAvailability($mediaIds, $sanitizedContent);

            $draft->content = $sanitizedContent;
            $draft->updated_by = $actor->id;
            $draft->save();

            $draft->media()->sync($mediaIds);

            return $draft->fresh(['updater:id,name']) ?? $draft;
        });
    }

    /**
     * Atomically validate and publish the persisted draft snapshot to the published snapshot.
     *
     * Lock ordering:
     * 1. Parent content_documents row (forUpdate)
     * 2. Draft content_snapshots row (forUpdate)
     * 3. Existing published content_snapshots row, if any (forUpdate)
     * 4. Referenced media rows ordered ascending by id (forUpdate)
     *
     * @return array{
     *     draft: ContentSnapshot,
     *     published: ContentSnapshot,
     *     published_changed: bool
     * }
     *
     * @throws ValidationException
     */
    public function publishDraft(
        string $pageKey,
        string $concurrencyToken,
        string $lifecycleToken,
        User $actor,
    ): array {
        abort_unless($this->isManageablePageKey($pageKey), 404);

        return DB::transaction(function () use (
            $pageKey,
            $concurrencyToken,
            $lifecycleToken,
            $actor,
        ): array {
            $document = ContentDocument::query()
                ->where('key', $pageKey)
                ->where('type', ContentDocument::TYPE_PAGE)
                ->lockForUpdate()
                ->first();

            abort_if($document === null, 404);

            $draft = ContentSnapshot::query()
                ->where('document_id', $document->id)
                ->where('state', ContentSnapshot::STATE_DRAFT)
                ->lockForUpdate()
                ->first();

            abort_if($draft === null, 404);

            $published = ContentSnapshot::query()
                ->where('document_id', $document->id)
                ->where('state', ContentSnapshot::STATE_PUBLISHED)
                ->lockForUpdate()
                ->first();

            if (
                ! hash_equals(
                    $this->computeConcurrencyToken($draft),
                    $concurrencyToken,
                ) ||
                ! hash_equals(
                    $this->computeLifecycleToken($draft, $published),
                    $lifecycleToken,
                )
            ) {
                throw ValidationException::withMessages([
                    'concurrency_token' => __(
                        'The page draft or published state has changed in another session. Reload the latest state before continuing.',
                    ),
                ]);
            }

            $canonicalContent = $this->validator->validateForPublish(
                $pageKey,
                $draft->content,
            );

            $mediaIds = $this->extractMediaIds($canonicalContent);
            sort($mediaIds, SORT_NUMERIC);

            $this->lockAndVerifyMediaAvailability($mediaIds, $canonicalContent);

            $normalizedCanonical = $this->normalizeForComparison(
                $canonicalContent,
            );
            $draftNeedsCanonicalSync =
                $this->normalizeForComparison($draft->content) !==
                $normalizedCanonical;

            if ($published !== null && ! $draftNeedsCanonicalSync) {
                $publishedMatchesContent =
                    $this->normalizeForComparison($published->content) ===
                    $normalizedCanonical;

                if ($publishedMatchesContent) {
                    $publishedMediaIds = $published
                        ->media()
                        ->pluck('media.id')
                        ->map(static fn (mixed $id): int => (int) $id)
                        ->sort()
                        ->values()
                        ->all();

                    if ($publishedMediaIds === $mediaIds) {
                        return [
                            'draft' => $draft->fresh(['updater:id,name']) ??
                                $draft,
                            'published' => $published->fresh([
                                'updater:id,name',
                            ]) ?? $published,
                            'published_changed' => false,
                        ];
                    }
                }
            }

            if ($draftNeedsCanonicalSync) {
                $draft->content = $canonicalContent;
                $draft->updated_by = $actor->id;
                $draft->save();
                $draft->media()->sync($mediaIds);
            }

            if ($published === null) {
                $published = ContentSnapshot::query()->create([
                    'document_id' => $document->id,
                    'state' => ContentSnapshot::STATE_PUBLISHED,
                    'content' => $canonicalContent,
                    'updated_by' => $actor->id,
                    'published_at' => now(),
                ]);
            } else {
                $published->content = $canonicalContent;
                $published->updated_by = $actor->id;
                $published->published_at = now();
                $published->save();
            }

            $published->media()->sync($mediaIds);

            return [
                'draft' => $draft->fresh(['updater:id,name']) ?? $draft,
                'published' => $published->fresh(['updater:id,name']) ??
                    $published,
                'published_changed' => true,
            ];
        });
    }

    /**
     * Atomically discard persisted draft changes by restoring the last published snapshot
     * content and re-synchronizing draft media pivots without altering published data.
     *
     * Lock ordering:
     * 1. Parent content_documents row (forUpdate)
     * 2. Draft content_snapshots row (forUpdate)
     * 3. Published content_snapshots row (forUpdate)
     * 4. Referenced media rows ordered ascending by id (forUpdate)
     *
     * @return array{
     *     draft: ContentSnapshot,
     *     published: ContentSnapshot,
     *     draft_changed: bool
     * }
     *
     * @throws ValidationException
     */
    public function discardDraft(
        string $pageKey,
        string $concurrencyToken,
        string $lifecycleToken,
        User $actor,
    ): array {
        abort_unless($this->isManageablePageKey($pageKey), 404);

        return DB::transaction(function () use (
            $pageKey,
            $concurrencyToken,
            $lifecycleToken,
            $actor,
        ): array {
            $document = ContentDocument::query()
                ->where('key', $pageKey)
                ->where('type', ContentDocument::TYPE_PAGE)
                ->lockForUpdate()
                ->first();

            abort_if($document === null, 404);

            $draft = ContentSnapshot::query()
                ->where('document_id', $document->id)
                ->where('state', ContentSnapshot::STATE_DRAFT)
                ->lockForUpdate()
                ->first();

            abort_if($draft === null, 404);

            $published = ContentSnapshot::query()
                ->where('document_id', $document->id)
                ->where('state', ContentSnapshot::STATE_PUBLISHED)
                ->lockForUpdate()
                ->first();

            if ($published === null) {
                throw ValidationException::withMessages([
                    'discard' => __(
                        'Cannot discard draft because no published snapshot exists for this page yet.',
                    ),
                ]);
            }

            if (
                ! hash_equals(
                    $this->computeConcurrencyToken($draft),
                    $concurrencyToken,
                ) ||
                ! hash_equals(
                    $this->computeLifecycleToken($draft, $published),
                    $lifecycleToken,
                )
            ) {
                throw ValidationException::withMessages([
                    'concurrency_token' => __(
                        'The page draft or published state has changed in another session. Reload the latest state before continuing.',
                    ),
                ]);
            }

            $canonicalPublished = $this->validator->validateAndSanitize(
                $pageKey,
                $published->content,
            );

            $mediaIds = $this->extractMediaIds($canonicalPublished);
            sort($mediaIds, SORT_NUMERIC);

            $this->lockAndVerifyMediaAvailability(
                $mediaIds,
                $canonicalPublished,
            );

            $normalizedPublished = $this->normalizeForComparison(
                $canonicalPublished,
            );

            if (
                $this->normalizeForComparison($draft->content) ===
                $normalizedPublished
            ) {
                $draftMediaIds = $draft
                    ->media()
                    ->pluck('media.id')
                    ->map(static fn (mixed $id): int => (int) $id)
                    ->sort()
                    ->values()
                    ->all();

                if ($draftMediaIds === $mediaIds) {
                    return [
                        'draft' => $draft->fresh(['updater:id,name']) ?? $draft,
                        'published' => $published->fresh(['updater:id,name']) ??
                            $published,
                        'draft_changed' => false,
                    ];
                }
            }

            $draft->content = $canonicalPublished;
            $draft->updated_by = $actor->id;
            $draft->save();

            $draft->media()->sync($mediaIds);

            return [
                'draft' => $draft->fresh(['updater:id,name']) ?? $draft,
                'published' => $published->fresh(['updater:id,name']) ??
                    $published,
                'draft_changed' => true,
            ];
        });
    }

    /**
     * Build read-only private preview props combining the persisted page draft snapshot
     * with the published site_settings snapshot (never falling back to fixtures).
     *
     * @return array{
     *     page: array<string, mixed>,
     *     siteSettings: array<string, mixed>,
     *     draft: ContentSnapshot,
     *     metadata: array{
     *         key: string,
     *         title: string,
     *         path: string,
     *         essential_section: string,
     *         summary: string
     *     }
     * }
     */
    public function buildPrivatePreviewData(string $pageKey): array
    {
        abort_unless($this->isManageablePageKey($pageKey), 404);

        $metadata = $this->pageMetadata($pageKey);
        abort_if($metadata === null, 404);

        $pageDocument = ContentDocument::query()
            ->where('key', $pageKey)
            ->where('type', ContentDocument::TYPE_PAGE)
            ->with(['draftSnapshot.updater:id,name'])
            ->first();

        $draft = $pageDocument?->draftSnapshot;
        abort_if($draft === null, 404);

        try {
            $canonicalDraft = $this->validator->validateAndSanitize(
                $pageKey,
                $draft->content,
            );
        } catch (ValidationException) {
            abort(
                422,
                __(
                    'Draft content does not match the CMS schema and cannot be previewed.',
                ),
            );
        }

        $settingsDocument = ContentDocument::query()
            ->where('key', ContentDocument::KEY_SITE_SETTINGS)
            ->where('type', ContentDocument::TYPE_GLOBAL_SETTINGS)
            ->with(['publishedSnapshot'])
            ->first();

        $publishedSettings = $settingsDocument?->publishedSnapshot;
        abort_if($publishedSettings === null, 404);

        $mediaUrlsById = $this->resolveCombinedMediaUrls(
            $canonicalDraft,
            $publishedSettings->content,
        );

        return [
            'page' => $this->publicContentResolver->resolvePageContent(
                $canonicalDraft,
                $mediaUrlsById,
            ),
            'siteSettings' => $this->publicContentResolver->resolveSiteSettings(
                $publishedSettings->content,
                $mediaUrlsById,
            ),
            'draft' => $draft,
            'metadata' => $metadata,
        ];
    }

    /**
     * Build read-only public props combining the validated published page snapshot
     * with the published site_settings snapshot. Never reads draft content or fixtures.
     *
     * @return array{
     *     page: array<string, mixed>,
     *     siteSettings: array<string, mixed>
     * }
     *
     * @throws PublishedContentUnavailableException
     */
    public function buildPublishedPublicData(string $pageKey): array
    {
        abort_unless($this->isManageablePageKey($pageKey), 404);

        $pageDocument = ContentDocument::query()
            ->where('key', $pageKey)
            ->where('type', ContentDocument::TYPE_PAGE)
            ->with(['publishedSnapshot'])
            ->first();

        $publishedPage = $pageDocument?->publishedSnapshot;
        if (! $publishedPage instanceof ContentSnapshot) {
            Log::warning('Public CMS page published snapshot is unavailable.', [
                'page_key' => $pageKey,
            ]);

            throw new PublishedContentUnavailableException;
        }

        try {
            $canonicalPublished = $this->validator->validateAndSanitize(
                $pageKey,
                $publishedPage->content,
            );
        } catch (Throwable) {
            Log::error('Public CMS page published snapshot failed schema validation.', [
                'page_key' => $pageKey,
            ]);

            throw new PublishedContentUnavailableException;
        }

        $settingsDocument = ContentDocument::query()
            ->where('key', ContentDocument::KEY_SITE_SETTINGS)
            ->where('type', ContentDocument::TYPE_GLOBAL_SETTINGS)
            ->with(['publishedSnapshot'])
            ->first();

        $publishedSettings = $settingsDocument?->publishedSnapshot;
        if (
            ! $publishedSettings instanceof ContentSnapshot ||
            ! $this->hasValidSiteSettingsEnvelope($publishedSettings->content)
        ) {
            Log::error('Public CMS site_settings published snapshot is missing or invalid.', [
                'page_key' => $pageKey,
            ]);

            throw new PublishedContentUnavailableException;
        }

        $settingsContent = $publishedSettings->content;
        $mediaUrlsById = $this->resolveCombinedMediaUrls(
            $canonicalPublished,
            $settingsContent,
        );

        return [
            'page' => $this->publicContentResolver->resolvePageContent(
                $canonicalPublished,
                $mediaUrlsById,
            ),
            'siteSettings' => $this->publicContentResolver->resolveSiteSettings(
                $settingsContent,
                $mediaUrlsById,
            ),
        ];
    }

    /**
     * Resolve all referenced media URLs from a page snapshot and global settings snapshot
     * using a single batched query.
     *
     * @param  array<string, mixed>  $pageContent
     * @param  array<string, mixed>  $settingsContent
     * @return array<int, string>
     */
    private function resolveCombinedMediaUrls(
        array $pageContent,
        array $settingsContent,
    ): array {
        $mediaIds = array_values(
            array_unique(
                array_merge(
                    $this->extractMediaIds($pageContent),
                    $this->extractMediaIds($settingsContent),
                ),
            ),
        );

        return $this->publicContentResolver->resolveMediaUrlMap($mediaIds);
    }

    /**
     * @param  array<string, mixed>  $content
     */
    private function hasValidSiteSettingsEnvelope(array $content): bool
    {
        if (($content['schema_version'] ?? null) !== 1) {
            return false;
        }

        $branding = $content['branding'] ?? null;
        $contact = $content['contact'] ?? null;
        $map = $content['map'] ?? null;
        $socialLinks = $content['social_links'] ?? null;

        return is_array($branding) &&
            is_string($branding['site_name'] ?? null) &&
            is_array($contact) &&
            is_string($contact['email'] ?? null) &&
            is_array($map) &&
            is_numeric($map['latitude'] ?? null) &&
            is_numeric($map['longitude'] ?? null) &&
            is_array($socialLinks);
    }

    /**
     * Lock referenced media rows in ascending ID order and verify existence, allowed disk,
     * allowed MIME type, safe relative path, and physical file presence.
     *
     * @param  list<int>  $mediaIds
     * @param  array<string, mixed>  $canonicalContent
     *
     * @throws ValidationException
     */
    private function lockAndVerifyMediaAvailability(
        array $mediaIds,
        array $canonicalContent,
    ): void {
        if ($mediaIds === []) {
            return;
        }

        $existingMedia = Media::query()
            ->whereIn('id', $mediaIds)
            ->orderBy('id')
            ->lockForUpdate()
            ->get(['id', 'disk', 'path', 'mime_type'])
            ->keyBy('id');

        $mediaErrors = [];

        foreach ($mediaIds as $mediaId) {
            /** @var Media|null $media */
            $media = $existingMedia->get($mediaId);

            if (
                $media === null ||
                ! in_array($media->disk, Media::ALLOWED_DISKS, true) ||
                ! in_array(
                    $media->mime_type,
                    Media::ALLOWED_MIME_TYPES,
                    true,
                ) ||
                ! MediaService::isSafeRelativePath($media->path) ||
                ! Storage::disk($media->disk)->exists($media->path)
            ) {
                $message = __(
                    'Media #:id was not found or is no longer available.',
                    [
                        'id' => $mediaId,
                    ],
                );

                $paths = $this->validator->findMediaFieldPaths(
                    $canonicalContent,
                    $mediaId,
                );

                if ($paths === []) {
                    $mediaErrors['content.sections'] = $message;
                } else {
                    foreach ($paths as $path) {
                        $mediaErrors[$path] = $message;
                    }
                }
            }
        }

        if ($mediaErrors !== []) {
            throw ValidationException::withMessages($mediaErrors);
        }
    }

    /**
     * Determine whether draft content differs from published content based on
     * normalized JSON payload comparison rather than timestamps alone.
     */
    public function hasUnpublishedChanges(
        ?ContentSnapshot $draft,
        ?ContentSnapshot $published,
    ): bool {
        if ($draft === null) {
            return false;
        }

        if ($published === null) {
            return true;
        }

        return $this->normalizeForComparison($draft->content) !==
            $this->normalizeForComparison($published->content);
    }

    /**
     * Count sections safely from a snapshot payload.
     *
     * @param  array<string, mixed>|null  $content
     * @return array{total: int, visible: int}
     */
    public function countSections(?array $content): array
    {
        if (! is_array($content) || ! is_array($content['sections'] ?? null)) {
            return ['total' => 0, 'visible' => 0];
        }

        $total = 0;
        $visible = 0;

        foreach ($content['sections'] as $section) {
            if (! is_array($section)) {
                continue;
            }

            $total++;

            if (($section['is_visible'] ?? false) === true) {
                $visible++;
            }
        }

        return [
            'total' => $total,
            'visible' => $visible,
        ];
    }

    /**
     * Resolve safe read-only media references for all *_media_id values in a snapshot payload.
     *
     * @param  array<string, mixed>  $payload
     * @return array<int, array{
     *     id: int,
     *     original_name: string,
     *     mime_type: string,
     *     size: int,
     *     alt_text: string,
     *     url: string
     * }>
     */
    public function resolveMediaReferences(array $payload): array
    {
        $ids = $this->extractMediaIds($payload);

        if ($ids === []) {
            return [];
        }

        $references = [];

        $mediaItems = Media::query()
            ->whereIn('id', $ids)
            ->get(['id', 'original_name', 'mime_type', 'size', 'alt_text']);

        foreach ($mediaItems as $media) {
            $references[$media->id] = [
                'id' => $media->id,
                'original_name' => $media->original_name,
                'mime_type' => $media->mime_type,
                'size' => $media->size,
                'alt_text' => $media->alt_text,
                'url' => route('media.show', $media, false),
            ];
        }

        return $references;
    }

    /**
     * Recursively collect unique positive integer media IDs referenced in a snapshot payload.
     *
     * @param  array<array-key, mixed>  $payload
     * @return list<int>
     */
    public function extractMediaIds(array $payload): array
    {
        $ids = [];

        $walk = static function (array $node) use (&$walk, &$ids): void {
            foreach ($node as $key => $value) {
                if (is_array($value)) {
                    $walk($value);

                    continue;
                }

                if (
                    is_string($key) &&
                    ($key === 'media_id' || str_ends_with($key, '_media_id')) &&
                    is_int($value) &&
                    $value > 0
                ) {
                    $ids[$value] = $value;
                }
            }
        };

        $walk($payload);

        return array_values($ids);
    }

    /**
     * Normalize associative array key order recursively while preserving list order,
     * so JSON object key ordering differences (e.g. from MySQL JSON columns) never
     * produce false-positive draft change flags.
     */
    private function normalizeForComparison(mixed $value): mixed
    {
        if (! is_array($value)) {
            return $value;
        }

        if (array_is_list($value)) {
            return array_map(
                fn (mixed $item): mixed => $this->normalizeForComparison($item),
                $value,
            );
        }

        $normalized = [];

        foreach ($value as $key => $item) {
            $normalized[$key] = $this->normalizeForComparison($item);
        }

        ksort($normalized, SORT_STRING);

        return $normalized;
    }
}
