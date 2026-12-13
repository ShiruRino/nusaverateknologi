<?php

namespace App\Services;

use App\Models\ContentDocument;
use App\Models\ContentSnapshot;
use App\Models\Media;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class PageContentSnapshotService
{
    public function __construct(
        private readonly PageContentValidator $validator,
    ) {}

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

            if ($mediaIds !== []) {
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
                            $sanitizedContent,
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

            $draft->content = $sanitizedContent;
            $draft->updated_by = $actor->id;
            $draft->save();

            $draft->media()->sync($mediaIds);

            return $draft->fresh(['updater:id,name']) ?? $draft;
        });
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
