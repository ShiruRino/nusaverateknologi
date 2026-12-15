<?php

namespace App\Services;

use App\Models\Media;
use App\Support\SafeUrl;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Throwable;

/**
 * Resolves persisted CMS snapshot payloads (page envelopes and global site_settings)
 * into safe presentation DTOs for React public/preview renderers without exposing
 * private storage disks or filesystem paths.
 */
class PublicContentResolver
{
    public function __construct(
        private readonly RestrictedHtmlSanitizer $htmlSanitizer,
    ) {}

    /**
     * Transform a validated canonical page payload into public/preview renderer props.
     * Filters out hidden sections and inactive repeatable items, resolves *_media_id to
     * private serving URLs (/media/{id}), and re-applies HTML/URL safety defense-in-depth.
     *
     * @param  array<string, mixed>  $pageContent
     * @param  array<int, string>  $mediaUrlsById
     * @return array{
     *     schema_version: int,
     *     seo: array{title: string, description: string},
     *     page_subtitle: string,
     *     sections: list<array<string, mixed>>
     * }
     */
    public function resolvePageContent(
        array $pageContent,
        array $mediaUrlsById,
    ): array {
        $rawSeo = is_array($pageContent['seo'] ?? null)
            ? $pageContent['seo']
            : [];
        $rawSections = is_array($pageContent['sections'] ?? null)
            ? $pageContent['sections']
            : [];

        $resolvedSections = [];

        foreach ($rawSections as $section) {
            if (! is_array($section)) {
                continue;
            }

            if (($section['is_visible'] ?? false) !== true) {
                continue;
            }

            $type = is_string($section['type'] ?? null) ? $section['type'] : '';
            $data = is_array($section['data'] ?? null) ? $section['data'] : [];

            $resolvedSections[] = [
                'id' => is_string($section['id'] ?? null) ? $section['id'] : '',
                'type' => $type,
                'layout' => is_string($section['layout'] ?? null)
                    ? $section['layout']
                    : '',
                'is_visible' => true,
                'data' => $this->resolveSectionData($type, $data, $mediaUrlsById),
            ];
        }

        return [
            'schema_version' => is_int($pageContent['schema_version'] ?? null)
                ? $pageContent['schema_version']
                : 1,
            'seo' => [
                'title' => is_string($rawSeo['title'] ?? null)
                    ? $rawSeo['title']
                    : '',
                'description' => is_string($rawSeo['description'] ?? null)
                    ? $rawSeo['description']
                    : '',
            ],
            'page_subtitle' => is_string($pageContent['page_subtitle'] ?? null)
                ? $pageContent['page_subtitle']
                : '',
            'sections' => $resolvedSections,
        ];
    }

    /**
     * Transform a persisted site_settings snapshot payload into public/preview layout props.
     *
     * @param  array<string, mixed>  $settingsContent
     * @param  array<int, string>  $mediaUrlsById
     * @return array{
     *     schema_version: int,
     *     branding: array{
     *         site_name: string,
     *         header_write_label: string,
     *         header_cta_label: string,
     *         copyright_text: string,
     *         logo_media_id: int|null,
     *         logo_url: string,
     *         logo_alt: string
     *     },
     *     contact: array{
     *         email: string,
     *         phone_or_whatsapp: string|null,
     *         studio_address: string,
     *         google_maps_url: string
     *     },
     *     map: array{
     *         latitude: float,
     *         longitude: float,
     *         zoom: int,
     *         popup_text: string,
     *         marker_media_id: int|null,
     *         marker_url: string,
     *         marker_alt: string
     *     },
     *     social_links: list<array{
     *         id: string,
     *         platform: string,
     *         label: string,
     *         url: string,
     *         is_active: bool
     *     }>
     * }
     */
    public function resolveSiteSettings(
        array $settingsContent,
        array $mediaUrlsById,
    ): array {
        $branding = is_array($settingsContent['branding'] ?? null)
            ? $settingsContent['branding']
            : [];
        $contact = is_array($settingsContent['contact'] ?? null)
            ? $settingsContent['contact']
            : [];
        $map = is_array($settingsContent['map'] ?? null)
            ? $settingsContent['map']
            : [];
        $rawSocialLinks = is_array($settingsContent['social_links'] ?? null)
            ? $settingsContent['social_links']
            : [];

        $logoMediaId = $this->readNullableMediaId(
            $branding['logo_media_id'] ?? null,
        );
        $markerMediaId = $this->readNullableMediaId(
            $map['marker_media_id'] ?? null,
        );

        $socialLinks = [];
        foreach ($rawSocialLinks as $item) {
            if (! is_array($item) || ($item['is_active'] ?? false) !== true) {
                continue;
            }

            $url = $this->sanitizeSafeUrl($item['url'] ?? null);
            if ($url === null) {
                continue;
            }

            $socialLinks[] = [
                'id' => $this->readString($item['id'] ?? null),
                'platform' => $this->readString($item['platform'] ?? null),
                'label' => $this->readString($item['label'] ?? null),
                'url' => $url,
                'is_active' => true,
            ];
        }

        return [
            'schema_version' => is_int(
                $settingsContent['schema_version'] ?? null,
            )
                ? $settingsContent['schema_version']
                : 1,
            'branding' => [
                'site_name' => $this->readString($branding['site_name'] ?? null),
                'header_write_label' => $this->readString(
                    $branding['header_write_label'] ?? null,
                ),
                'header_cta_label' => $this->readString(
                    $branding['header_cta_label'] ?? null,
                ),
                'copyright_text' => $this->readString(
                    $branding['copyright_text'] ?? null,
                ),
                'logo_media_id' => $logoMediaId,
                'logo_url' => $this->resolveMediaUrl(
                    $logoMediaId,
                    $mediaUrlsById,
                ) ?? '',
                'logo_alt' => $this->readString($branding['logo_alt'] ?? null),
            ],
            'contact' => [
                'email' => $this->readString($contact['email'] ?? null),
                'phone_or_whatsapp' => $this->readNullableString(
                    $contact['phone_or_whatsapp'] ?? null,
                ),
                'studio_address' => $this->readString(
                    $contact['studio_address'] ?? null,
                ),
                'google_maps_url' => $this->sanitizeSafeUrl(
                    $contact['google_maps_url'] ?? null,
                ) ?? '',
            ],
            'map' => [
                'latitude' => is_numeric($map['latitude'] ?? null)
                    ? (float) $map['latitude']
                    : 0.0,
                'longitude' => is_numeric($map['longitude'] ?? null)
                    ? (float) $map['longitude']
                    : 0.0,
                'zoom' => is_numeric($map['zoom'] ?? null)
                    ? (int) $map['zoom']
                    : 15,
                'popup_text' => $this->readString($map['popup_text'] ?? null),
                'marker_media_id' => $markerMediaId,
                'marker_url' => $this->resolveMediaUrl(
                    $markerMediaId,
                    $mediaUrlsById,
                ) ?? '',
                'marker_alt' => $this->readString($map['marker_alt'] ?? null),
            ],
            'social_links' => $socialLinks,
        ];
    }

    /**
     * Resolve safe relative /media/{id} URLs for valid media records with existing physical
     * files, without exposing private storage disks or filesystem paths.
     *
     * @param  list<int>  $mediaIds
     * @return array<int, string>
     */
    public function resolveMediaUrlMap(array $mediaIds): array
    {
        if ($mediaIds === []) {
            return [];
        }

        $uniqueIds = array_values(array_unique($mediaIds));
        $records = Media::query()
            ->whereIn('id', $uniqueIds)
            ->get(['id', 'disk', 'path', 'mime_type'])
            ->keyBy('id');

        $urls = [];

        foreach ($uniqueIds as $id) {
            $media = $records->get($id);

            if (! $media instanceof Media) {
                Log::warning('Referenced CMS media record could not be found.', [
                    'media_id' => $id,
                ]);

                continue;
            }

            if (
                ! in_array($media->disk, Media::ALLOWED_DISKS, true) ||
                ! in_array($media->mime_type, Media::ALLOWED_MIME_TYPES, true) ||
                ! MediaService::isSafeRelativePath($media->path)
            ) {
                Log::warning('Referenced CMS media record has invalid metadata.', [
                    'media_id' => $media->id,
                ]);

                continue;
            }

            $fileExists = false;

            try {
                $fileExists = Storage::disk($media->disk)->exists($media->path);
            } catch (Throwable) {
                $fileExists = false;
            }

            if (! $fileExists) {
                Log::warning('Referenced CMS media file is missing or unreadable on storage.', [
                    'media_id' => $media->id,
                ]);

                continue;
            }

            $urls[$media->id] = route('media.show', $media, false);
        }

        return $urls;
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<int, string>  $mediaUrlsById
     * @return array<string, mixed>
     */
    private function resolveSectionData(
        string $type,
        array $data,
        array $mediaUrlsById,
    ): array {
        return match ($type) {
            'hero_carousel' => $this->resolveHeroCarousel($data, $mediaUrlsById),
            'services' => $this->resolveActiveItemsSection($data),
            'work_process' => $this->resolveActiveItemsSection($data),
            'tech_stack' => $this->resolveTechStack($data, $mediaUrlsById),
            'portfolio_products' => $this->resolvePortfolioProducts(
                $data,
                $mediaUrlsById,
            ),
            'clients' => $this->resolveClients($data, $mediaUrlsById),
            'advantages' => $this->resolveActiveItemsSection($data),
            'cta' => $this->resolveCta($data),
            'about_hero' => $this->resolveAboutHero($data, $mediaUrlsById),
            'studio_intro' => $this->resolveStudioIntro($data, $mediaUrlsById),
            'vision_mission' => $this->resolveVisionMission($data),
            'company_values' => $this->resolveCompanyValues(
                $data,
                $mediaUrlsById,
            ),
            'contact' => $data,
            'text_image' => $this->resolveTextImage($data, $mediaUrlsById),
            default => $data,
        };
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<int, string>  $mediaUrlsById
     * @return array<string, mixed>
     */
    private function resolveHeroCarousel(
        array $data,
        array $mediaUrlsById,
    ): array {
        $rawSlides = is_array($data['slides'] ?? null) ? $data['slides'] : [];
        $slides = [];

        foreach ($rawSlides as $slide) {
            if (! is_array($slide) || ($slide['is_active'] ?? false) !== true) {
                continue;
            }

            $mediaId = $this->readNullableMediaId(
                $slide['background_media_id'] ?? null,
            );

            $slides[] = [
                'id' => $this->readString($slide['id'] ?? null),
                'is_active' => true,
                'eyebrow' => $this->readString($slide['eyebrow'] ?? null),
                'title' => $this->readString($slide['title'] ?? null),
                'title_highlight' => $this->readNullableString(
                    $slide['title_highlight'] ?? null,
                ),
                'subtitle' => $this->readString($slide['subtitle'] ?? null),
                'background_media_id' => $mediaId,
                'background_url' => $this->resolveMediaUrl(
                    $mediaId,
                    $mediaUrlsById,
                ) ?? '',
                'background_alt' => $this->readString(
                    $slide['background_alt'] ?? null,
                ),
                'primary_cta' => $this->resolveCtaObject(
                    $slide['primary_cta'] ?? null,
                ),
                'secondary_cta' => $this->resolveCtaObject(
                    $slide['secondary_cta'] ?? null,
                ),
            ];
        }

        $resolved = [
            'slides' => $slides,
            'autoplay_ms' => is_int($data['autoplay_ms'] ?? null)
                ? $data['autoplay_ms']
                : 4500,
            'show_code_panel' => (bool) ($data['show_code_panel'] ?? true),
            'location_badge_label' => $this->readNullableString(
                $data['location_badge_label'] ?? null,
            ),
            'location_badge_url' => $this->sanitizeSafeUrl(
                $data['location_badge_url'] ?? null,
            ),
        ];

        $coordinateLat = $this->readNullableString(
            $data['coordinate_lat'] ?? null,
        );
        if ($coordinateLat !== null) {
            $resolved['coordinate_lat'] = $coordinateLat;
        }

        $coordinateLng = $this->readNullableString(
            $data['coordinate_lng'] ?? null,
        );
        if ($coordinateLng !== null) {
            $resolved['coordinate_lng'] = $coordinateLng;
        }

        $exploreLabel = $this->readNullableString(
            $data['explore_label'] ?? null,
        );
        if ($exploreLabel !== null) {
            $resolved['explore_label'] = $exploreLabel;
        }

        $exploreUrl = $this->sanitizeSafeUrl($data['explore_url'] ?? null);
        if ($exploreUrl !== null) {
            $resolved['explore_url'] = $exploreUrl;
        }

        return $resolved;
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function resolveActiveItemsSection(array $data): array
    {
        $rawItems = is_array($data['items'] ?? null) ? $data['items'] : [];
        $activeItems = [];

        foreach ($rawItems as $item) {
            if (! is_array($item) || ($item['is_active'] ?? false) !== true) {
                continue;
            }

            $activeItems[] = $item;
        }

        $data['items'] = $activeItems;

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<int, string>  $mediaUrlsById
     * @return array<string, mixed>
     */
    private function resolveTechStack(array $data, array $mediaUrlsById): array
    {
        $rawItems = is_array($data['items'] ?? null) ? $data['items'] : [];
        $items = [];

        foreach ($rawItems as $item) {
            if (! is_array($item) || ($item['is_active'] ?? false) !== true) {
                continue;
            }

            $mediaId = $this->readNullableMediaId(
                $item['icon_media_id'] ?? null,
            );

            $items[] = [
                'id' => $this->readString($item['id'] ?? null),
                'is_active' => true,
                'name' => $this->readString($item['name'] ?? null),
                'icon_media_id' => $mediaId,
                'icon_url' => $this->resolveMediaUrl(
                    $mediaId,
                    $mediaUrlsById,
                ) ?? '',
                'icon_alt' => $this->readString($item['icon_alt'] ?? null),
            ];
        }

        $data['items'] = $items;

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<int, string>  $mediaUrlsById
     * @return array<string, mixed>
     */
    private function resolvePortfolioProducts(
        array $data,
        array $mediaUrlsById,
    ): array {
        $rawItems = is_array($data['items'] ?? null) ? $data['items'] : [];
        $items = [];

        foreach ($rawItems as $item) {
            if (! is_array($item) || ($item['is_active'] ?? false) !== true) {
                continue;
            }

            $mediaId = $this->readNullableMediaId(
                $item['thumbnail_media_id'] ?? null,
            );

            $items[] = [
                'id' => $this->readString($item['id'] ?? null),
                'is_active' => true,
                'category' => $this->readString($item['category'] ?? null),
                'title' => $this->readString($item['title'] ?? null),
                'description' => $this->readString($item['description'] ?? null),
                'thumbnail_media_id' => $mediaId,
                'thumbnail_url' => $this->resolveMediaUrl(
                    $mediaId,
                    $mediaUrlsById,
                ),
                'thumbnail_alt' => $this->readNullableString(
                    $item['thumbnail_alt'] ?? null,
                ),
                'url' => $this->sanitizeSafeUrl($item['url'] ?? null),
            ];
        }

        $data['items'] = $items;

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<int, string>  $mediaUrlsById
     * @return array<string, mixed>
     */
    private function resolveClients(array $data, array $mediaUrlsById): array
    {
        $rawItems = is_array($data['items'] ?? null) ? $data['items'] : [];
        $items = [];

        foreach ($rawItems as $item) {
            if (! is_array($item) || ($item['is_active'] ?? false) !== true) {
                continue;
            }

            $mediaId = $this->readNullableMediaId(
                $item['logo_media_id'] ?? null,
            );

            $items[] = [
                'id' => $this->readString($item['id'] ?? null),
                'is_active' => true,
                'name' => $this->readString($item['name'] ?? null),
                'logo_media_id' => $mediaId,
                'logo_url' => $this->resolveMediaUrl(
                    $mediaId,
                    $mediaUrlsById,
                ) ?? '',
                'logo_alt' => $this->readString($item['logo_alt'] ?? null),
                'url' => $this->sanitizeSafeUrl($item['url'] ?? null),
            ];
        }

        $data['items'] = $items;

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function resolveCta(array $data): array
    {
        $data['button_url'] = $this->sanitizeSafeUrl(
            $data['button_url'] ?? null,
        ) ?? '#';

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<int, string>  $mediaUrlsById
     * @return array<string, mixed>
     */
    private function resolveAboutHero(array $data, array $mediaUrlsById): array
    {
        $mediaId = $this->readNullableMediaId(
            $data['background_media_id'] ?? null,
        );

        return [
            'title' => $this->readString($data['title'] ?? null),
            'subtitle' => $this->readString($data['subtitle'] ?? null),
            'background_media_id' => $mediaId,
            'background_url' => $this->resolveMediaUrl(
                $mediaId,
                $mediaUrlsById,
            ) ?? '',
            'background_alt' => $this->readString(
                $data['background_alt'] ?? null,
            ),
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<int, string>  $mediaUrlsById
     * @return array<string, mixed>
     */
    private function resolveStudioIntro(
        array $data,
        array $mediaUrlsById,
    ): array {
        $mediaId = $this->readNullableMediaId($data['image_media_id'] ?? null);

        return [
            'section_title' => $this->readString(
                $data['section_title'] ?? null,
            ),
            'section_title_highlight' => $this->readNullableString(
                $data['section_title_highlight'] ?? null,
            ),
            'section_description' => $this->readNullableString(
                $data['section_description'] ?? null,
            ),
            'intro_heading' => $this->readString(
                $data['intro_heading'] ?? null,
            ),
            'intro_highlight' => $this->readNullableString(
                $data['intro_highlight'] ?? null,
            ),
            'body_html' => $this->htmlSanitizer->sanitize(
                $this->readString($data['body_html'] ?? null),
                RestrictedHtmlSanitizer::MODE_BLOCK,
            ),
            'image_media_id' => $mediaId,
            'image_url' => $this->resolveMediaUrl(
                $mediaId,
                $mediaUrlsById,
            ) ?? '',
            'image_alt' => $this->readString($data['image_alt'] ?? null),
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function resolveVisionMission(array $data): array
    {
        $rawMissionItems = is_array($data['mission_items'] ?? null)
            ? $data['mission_items']
            : [];
        $missionItems = [];

        foreach ($rawMissionItems as $item) {
            if (! is_array($item) || ($item['is_active'] ?? false) !== true) {
                continue;
            }

            $missionItems[] = [
                'id' => $this->readString($item['id'] ?? null),
                'is_active' => true,
                'text_html' => $this->htmlSanitizer->sanitize(
                    $this->readString($item['text_html'] ?? null),
                    RestrictedHtmlSanitizer::MODE_INLINE,
                ),
            ];
        }

        $data['mission_items'] = $missionItems;

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<int, string>  $mediaUrlsById
     * @return array<string, mixed>
     */
    private function resolveCompanyValues(
        array $data,
        array $mediaUrlsById,
    ): array {
        $rawItems = is_array($data['items'] ?? null) ? $data['items'] : [];
        $items = [];

        foreach ($rawItems as $item) {
            if (! is_array($item) || ($item['is_active'] ?? false) !== true) {
                continue;
            }

            $items[] = [
                'id' => $this->readString($item['id'] ?? null),
                'is_active' => true,
                'label' => $this->readString($item['label'] ?? null),
                'description' => $this->readString($item['description'] ?? null),
            ];
        }

        $rawPhotos = is_array($data['photos'] ?? null) ? $data['photos'] : [];
        $photos = [];

        foreach ($rawPhotos as $photo) {
            if (! is_array($photo) || ($photo['is_active'] ?? false) !== true) {
                continue;
            }

            $mediaId = $this->readNullableMediaId($photo['media_id'] ?? null);

            $photos[] = [
                'id' => $this->readString($photo['id'] ?? null),
                'is_active' => true,
                'media_id' => $mediaId,
                'url' => $this->resolveMediaUrl(
                    $mediaId,
                    $mediaUrlsById,
                ) ?? '',
                'alt' => $this->readString($photo['alt'] ?? null),
            ];
        }

        $data['items'] = $items;
        $data['photos'] = $photos;

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<int, string>  $mediaUrlsById
     * @return array<string, mixed>
     */
    private function resolveTextImage(array $data, array $mediaUrlsById): array
    {
        $mediaId = $this->readNullableMediaId($data['media_id'] ?? null);

        return [
            'heading' => $this->readString($data['heading'] ?? null),
            'heading_highlight' => $this->readNullableString(
                $data['heading_highlight'] ?? null,
            ),
            'body_html' => $this->htmlSanitizer->sanitize(
                $this->readString($data['body_html'] ?? null),
                RestrictedHtmlSanitizer::MODE_BLOCK,
            ),
            'media_id' => $mediaId,
            'media_url' => $this->resolveMediaUrl($mediaId, $mediaUrlsById),
            'media_alt' => $this->readNullableString($data['media_alt'] ?? null),
            'cta' => $this->resolveCtaObject($data['cta'] ?? null),
        ];
    }

    /**
     * @return array{label: string, url: string}|null
     */
    private function resolveCtaObject(mixed $rawCta): ?array
    {
        if (! is_array($rawCta)) {
            return null;
        }

        $label = $this->readString($rawCta['label'] ?? null);
        $url = $this->sanitizeSafeUrl($rawCta['url'] ?? null);

        if ($label === '' || $url === null) {
            return null;
        }

        return [
            'label' => $label,
            'url' => $url,
        ];
    }

    /**
     * @param  array<int, string>  $mediaUrlsById
     */
    private function resolveMediaUrl(
        ?int $mediaId,
        array $mediaUrlsById,
    ): ?string {
        if ($mediaId === null) {
            return null;
        }

        return $mediaUrlsById[$mediaId] ?? null;
    }

    private function readNullableMediaId(mixed $value): ?int
    {
        return is_int($value) && $value > 0 ? $value : null;
    }

    private function readString(mixed $value): string
    {
        return is_string($value) ? $value : '';
    }

    private function readNullableString(mixed $value): ?string
    {
        return is_string($value) && $value !== '' ? $value : null;
    }

    private function sanitizeSafeUrl(mixed $value): ?string
    {
        if (! is_string($value) || ! SafeUrl::isValid($value)) {
            return null;
        }

        return trim($value);
    }
}
