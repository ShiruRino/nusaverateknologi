<?php

namespace App\Services;

use App\Models\ContentDocument;
use App\Models\ContentSnapshot;
use App\Models\Media;

class PageContentSnapshotService
{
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
