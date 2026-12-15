<?php

namespace App\Services;

use App\Models\ContentDocument;
use App\Support\SafeUrl;
use Illuminate\Validation\ValidationException;

final class PageContentValidator
{
    private const string UUID_V4_REGEX = '/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i';

    /**
     * @var array<string, string>
     */
    public const array ESSENTIAL_SECTION_BY_PAGE = [
        ContentDocument::KEY_HOME => 'hero_carousel',
        ContentDocument::KEY_ABOUT => 'about_hero',
        ContentDocument::KEY_CONTACT => 'contact',
    ];

    /**
     * @var array<string, list<string>>
     */
    public const array ALLOWED_SECTIONS_BY_PAGE = [
        ContentDocument::KEY_HOME => [
            'hero_carousel',
            'services',
            'work_process',
            'tech_stack',
            'portfolio_products',
            'clients',
            'advantages',
            'cta',
            'studio_intro',
            'vision_mission',
            'company_values',
            'text_image',
        ],
        ContentDocument::KEY_ABOUT => [
            'about_hero',
            'studio_intro',
            'vision_mission',
            'company_values',
            'services',
            'work_process',
            'tech_stack',
            'portfolio_products',
            'clients',
            'advantages',
            'cta',
            'text_image',
        ],
        ContentDocument::KEY_CONTACT => ['contact', 'cta', 'text_image'],
    ];

    /**
     * @var array<string, list<string>>
     */
    public const array ALLOWED_LAYOUTS_BY_TYPE = [
        'hero_carousel' => ['legacy_split', 'centered_banner'],
        'services' => ['grid_3', 'grid_2'],
        'work_process' => ['grid_3', 'horizontal_steps'],
        'tech_stack' => ['chip_wrap', 'grid_compact'],
        'portfolio_products' => ['two_col_cards', 'three_col_cards'],
        'clients' => ['logo_grid_4', 'logo_grid_3'],
        'advantages' => ['grid_3', 'grid_2'],
        'cta' => ['banner_left', 'banner_centered'],
        'about_hero' => ['fixed_right_split', 'top_banner'],
        'studio_intro' => ['image_left_text_right', 'text_left_image_right'],
        'vision_mission' => ['two_col_equal', 'stacked'],
        'company_values' => ['list_left_photos_right', 'list_only'],
        'contact' => ['flip_card_with_map', 'split_card_and_map'],
        'text_image' => ['image_left', 'image_right', 'text_only'],
    ];

    /**
     * @var list<string>
     */
    private const array SERVICE_ICONS = [
        'lightbulb',
        'code',
        'smartphone',
        'puzzle',
        'chart_line',
        'headset',
        'shield',
        'layers',
        'database',
        'globe',
    ];

    /**
     * @var list<string>
     */
    private const array WORK_PROCESS_ICONS = [
        'search',
        'pencil_ruler',
        'laptop_code',
        'shield_check',
        'rocket',
        'compass',
        'wrench',
        'check_circle',
    ];

    /**
     * @var list<string>
     */
    private const array VISION_ICONS = ['eye', 'compass', 'sparkles'];

    /**
     * @var list<string>
     */
    private const array MISSION_ICONS = [
        'bullseye',
        'target',
        'flag',
        'check_circle',
    ];

    public function __construct(
        private readonly RestrictedHtmlSanitizer $htmlSanitizer,
    ) {}

    /**
     * Validate and sanitize a full page draft payload, returning canonical content.
     *
     * @param  array<array-key, mixed>  $rawContent
     * @return array{
     *     schema_version: int,
     *     seo: array{title: string, description: string},
     *     page_subtitle: string,
     *     sections: list<array<string, mixed>>
     * }
     *
     * @throws ValidationException
     */
    public function validateAndSanitize(
        string $pageKey,
        array $rawContent,
    ): array {
        if (! isset(self::ESSENTIAL_SECTION_BY_PAGE[$pageKey])) {
            throw ValidationException::withMessages([
                'page' => $this->msg(
                    'The selected page key is not manageable.',
                ),
            ]);
        }

        $errors = [];

        if (! $this->isJsonObject($rawContent)) {
            throw ValidationException::withMessages([
                'content' => $this->msg(
                    'The page content must be a valid JSON object.',
                ),
            ]);
        }

        $this->rejectUnknownKeys($errors, 'content', $rawContent, [
            'schema_version',
            'seo',
            'page_subtitle',
            'sections',
        ]);

        $schemaVersion = $rawContent['schema_version'] ?? null;
        if (! is_int($schemaVersion) || $schemaVersion !== 1) {
            $errors['content.schema_version'] = $this->msg(
                'The schema version must equal 1.',
            );
        }

        $seoTitle = '';
        $seoDescription = '';
        $rawSeo = $rawContent['seo'] ?? null;

        if (! $this->isJsonObject($rawSeo)) {
            $errors['content.seo'] = $this->msg(
                'The SEO metadata block is required.',
            );
        } else {
            /** @var array<string, mixed> $rawSeo */
            $this->rejectUnknownKeys($errors, 'content.seo', $rawSeo, [
                'title',
                'description',
            ]);
            $seoTitle = $this->validateRequiredString(
                $errors,
                'content.seo.title',
                $rawSeo['title'] ?? null,
                160,
            );
            $seoDescription = $this->validateRequiredString(
                $errors,
                'content.seo.description',
                $rawSeo['description'] ?? null,
                320,
            );
        }

        $pageSubtitle = $this->validateRequiredString(
            $errors,
            'content.page_subtitle',
            $rawContent['page_subtitle'] ?? null,
            80,
        );

        $sanitizedSections = [];
        $rawSections = $rawContent['sections'] ?? null;

        if (! is_array($rawSections) || ! array_is_list($rawSections)) {
            $errors['content.sections'] = $this->msg(
                'The sections field must be an ordered list.',
            );
        } else {
            $essentialType = self::ESSENTIAL_SECTION_BY_PAGE[$pageKey];
            $allowedTypes = self::ALLOWED_SECTIONS_BY_PAGE[$pageKey];
            $essentialCount = 0;
            $seenUuids = [];

            foreach ($rawSections as $index => $rawSection) {
                $sectionPrefix = "content.sections.{$index}";

                if (! $this->isJsonObject($rawSection)) {
                    $errors[$sectionPrefix] = $this->msg(
                        'Each section must be a valid object.',
                    );

                    continue;
                }

                /** @var array<string, mixed> $rawSection */
                $this->rejectUnknownKeys($errors, $sectionPrefix, $rawSection, [
                    'id',
                    'type',
                    'layout',
                    'is_visible',
                    'data',
                ]);

                $sectionId = $this->validateUuidV4(
                    $errors,
                    "{$sectionPrefix}.id",
                    $rawSection['id'] ?? null,
                    $seenUuids,
                );

                $rawType = $rawSection['type'] ?? null;
                $type = '';

                if (
                    ! is_string($rawType) ||
                    ! in_array($rawType, $allowedTypes, true)
                ) {
                    $errors["{$sectionPrefix}.type"] = $this->msg(
                        'The selected section type is not allowed on this page.',
                    );
                } else {
                    $type = $rawType;
                }

                $rawLayout = $rawSection['layout'] ?? null;
                $layout = '';

                if ($type !== '') {
                    $allowedLayouts = self::ALLOWED_LAYOUTS_BY_TYPE[$type];

                    if (
                        ! is_string($rawLayout) ||
                        ! in_array($rawLayout, $allowedLayouts, true)
                    ) {
                        $errors["{$sectionPrefix}.layout"] = $this->msg(
                            'The selected section layout is invalid.',
                        );
                    } else {
                        $layout = $rawLayout;
                    }
                }

                $rawVisible = $rawSection['is_visible'] ?? null;
                $isVisible = false;

                if (! is_bool($rawVisible)) {
                    $errors["{$sectionPrefix}.is_visible"] = $this->msg(
                        'Section visibility must be a boolean.',
                    );
                } else {
                    $isVisible = $rawVisible;
                }

                if ($type === $essentialType) {
                    $essentialCount++;

                    if ($essentialCount > 1) {
                        $errors["{$sectionPrefix}.type"] = $this->msg(
                            'An essential section may appear only once on this page.',
                        );
                    } elseif ($index !== 0) {
                        $errors["{$sectionPrefix}.type"] = $this->msg(
                            'The essential section must remain the first section on this page.',
                        );
                    }

                    if (is_bool($rawVisible) && $rawVisible !== true) {
                        $errors["{$sectionPrefix}.is_visible"] = $this->msg(
                            'The essential section cannot be hidden.',
                        );
                    }
                }

                $rawData = $rawSection['data'] ?? null;
                $sanitizedData = [];

                if (! $this->isJsonObject($rawData)) {
                    $errors["{$sectionPrefix}.data"] = $this->msg(
                        'Section data must be a valid object.',
                    );
                } elseif ($type !== '') {
                    /** @var array<string, mixed> $rawData */
                    $sanitizedData = $this->validateSectionData(
                        $errors,
                        "{$sectionPrefix}.data",
                        $type,
                        $layout,
                        $isVisible,
                        $rawData,
                        $seenUuids,
                    );
                }

                $sanitizedSections[] = [
                    'id' => $sectionId,
                    'type' => $type,
                    'layout' => $layout,
                    'is_visible' => $isVisible,
                    'data' => $sanitizedData,
                ];
            }

            if ($essentialCount === 0) {
                $errors['content.sections'] = $this->msg(
                    'The required essential section for this page is missing.',
                );
            }
        }

        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }

        return [
            'schema_version' => 1,
            'seo' => [
                'title' => $seoTitle,
                'description' => $seoDescription,
            ],
            'page_subtitle' => $pageSubtitle,
            'sections' => $sanitizedSections,
        ];
    }

    /**
     * Validate and sanitize a persisted draft snapshot for publishing, applying
     * publish-readiness rules on top of the full draft schema contract.
     *
     * @param  array<array-key, mixed>  $rawContent
     * @return array{
     *     schema_version: int,
     *     seo: array{title: string, description: string},
     *     page_subtitle: string,
     *     sections: list<array<string, mixed>>
     * }
     *
     * @throws ValidationException
     */
    public function validateForPublish(
        string $pageKey,
        array $rawContent,
    ): array {
        $canonical = $this->validateAndSanitize($pageKey, $rawContent);
        $publishErrors = [];

        foreach ($canonical['sections'] as $index => $section) {
            if (($section['is_visible'] ?? false) !== true) {
                continue;
            }

            if (($section['type'] ?? '') === 'clients') {
                $data = is_array($section['data'] ?? null)
                    ? $section['data']
                    : [];
                $items = is_array($data['items'] ?? null) ? $data['items'] : [];
                $hasActiveItem = false;

                foreach ($items as $item) {
                    if (
                        is_array($item) &&
                        ($item['is_active'] ?? false) === true
                    ) {
                        $hasActiveItem = true;

                        break;
                    }
                }

                if (! $hasActiveItem) {
                    $publishErrors["content.sections.{$index}.data.items"] = $this->msg(
                        'Visible clients section must have at least 1 active item before publishing.',
                    );
                }
            }
        }

        if ($publishErrors !== []) {
            throw ValidationException::withMessages($publishErrors);
        }

        return $canonical;
    }

    /**
     * Collect all dot-notated field paths referencing a specific media ID within validated content.
     *
     * @param  array<string, mixed>  $content
     * @return list<string>
     */
    public function findMediaFieldPaths(
        array $content,
        int $targetMediaId,
    ): array {
        $paths = [];

        $walk = static function (array $node, string $prefix) use (
            &$walk,
            &$paths,
            $targetMediaId,
        ): void {
            foreach ($node as $key => $value) {
                $path = $prefix === '' ? (string) $key : "{$prefix}.{$key}";

                if (is_array($value)) {
                    $walk($value, $path);

                    continue;
                }

                if (
                    is_string($key) &&
                    ($key === 'media_id' || str_ends_with($key, '_media_id')) &&
                    $value === $targetMediaId
                ) {
                    $paths[] = $path;
                }
            }
        };

        $walk($content, 'content');

        return $paths;
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, mixed>  $data
     * @param  array<string, bool>  $seenUuids
     * @return array<string, mixed>
     */
    private function validateSectionData(
        array &$errors,
        string $prefix,
        string $type,
        string $layout,
        bool $isVisible,
        array $data,
        array &$seenUuids,
    ): array {
        return match ($type) {
            'hero_carousel' => $this->validateHeroCarousel(
                $errors,
                $prefix,
                $data,
                $seenUuids,
            ),
            'services' => $this->validateServices(
                $errors,
                $prefix,
                $data,
                $seenUuids,
            ),
            'work_process' => $this->validateWorkProcess(
                $errors,
                $prefix,
                $data,
                $seenUuids,
            ),
            'tech_stack' => $this->validateTechStack(
                $errors,
                $prefix,
                $data,
                $seenUuids,
            ),
            'portfolio_products' => $this->validatePortfolioProducts(
                $errors,
                $prefix,
                $data,
                $seenUuids,
            ),
            'clients' => $this->validateClients(
                $errors,
                $prefix,
                $isVisible,
                $data,
                $seenUuids,
            ),
            'advantages' => $this->validateAdvantages(
                $errors,
                $prefix,
                $data,
                $seenUuids,
            ),
            'cta' => $this->validateCtaSection($errors, $prefix, $data),
            'about_hero' => $this->validateAboutHero($errors, $prefix, $data),
            'studio_intro' => $this->validateStudioIntro(
                $errors,
                $prefix,
                $data,
            ),
            'vision_mission' => $this->validateVisionMission(
                $errors,
                $prefix,
                $data,
                $seenUuids,
            ),
            'company_values' => $this->validateCompanyValues(
                $errors,
                $prefix,
                $data,
                $seenUuids,
            ),
            'contact' => $this->validateContact($errors, $prefix, $data),
            'text_image' => $this->validateTextImage(
                $errors,
                $prefix,
                $layout,
                $data,
            ),
            default => [],
        };
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, mixed>  $data
     * @param  array<string, bool>  $seenUuids
     * @return array<string, mixed>
     */
    private function validateHeroCarousel(
        array &$errors,
        string $prefix,
        array $data,
        array &$seenUuids,
    ): array {
        $this->rejectUnknownKeys($errors, $prefix, $data, [
            'autoplay_ms',
            'show_code_panel',
            'location_badge_label',
            'location_badge_url',
            'coordinate_lat',
            'coordinate_lng',
            'explore_label',
            'explore_url',
            'slides',
        ]);

        $autoplay = $data['autoplay_ms'] ?? null;
        if (! is_int($autoplay) || $autoplay < 0 || $autoplay > 15000) {
            $errors["{$prefix}.autoplay_ms"] = $this->msg(
                'Autoplay interval must be an integer between 0 and 15000.',
            );
        }

        $showCodePanel = $this->validateRequiredBool(
            $errors,
            "{$prefix}.show_code_panel",
            $data['show_code_panel'] ?? null,
        );
        $locationBadgeLabel = $this->validateNullableString(
            $errors,
            "{$prefix}.location_badge_label",
            $data['location_badge_label'] ?? null,
            60,
        );
        $locationBadgeUrl = $this->validateNullableSafeUrl(
            $errors,
            "{$prefix}.location_badge_url",
            $data['location_badge_url'] ?? null,
            255,
        );

        $slides = [];
        $rawSlides = $data['slides'] ?? null;

        if (! is_array($rawSlides) || ! array_is_list($rawSlides)) {
            $errors["{$prefix}.slides"] = $this->msg(
                'Hero slides must be an ordered list.',
            );
        } else {
            $count = count($rawSlides);

            if ($count < 1 || $count > 6) {
                $errors["{$prefix}.slides"] = $this->msg(
                    'Hero carousel must contain between 1 and 6 slides.',
                );
            }

            $activeCount = 0;

            foreach ($rawSlides as $idx => $rawSlide) {
                $itemPrefix = "{$prefix}.slides.{$idx}";

                if (! $this->isJsonObject($rawSlide)) {
                    $errors[$itemPrefix] = $this->msg(
                        'Each slide must be a valid object.',
                    );

                    continue;
                }

                /** @var array<string, mixed> $rawSlide */
                $this->rejectUnknownKeys($errors, $itemPrefix, $rawSlide, [
                    'id',
                    'is_active',
                    'eyebrow',
                    'title',
                    'title_highlight',
                    'subtitle',
                    'background_media_id',
                    'background_alt',
                    'primary_cta',
                    'secondary_cta',
                ]);

                $slideId = $this->validateUuidV4(
                    $errors,
                    "{$itemPrefix}.id",
                    $rawSlide['id'] ?? null,
                    $seenUuids,
                );
                $isActive = $this->validateRequiredBool(
                    $errors,
                    "{$itemPrefix}.is_active",
                    $rawSlide['is_active'] ?? null,
                );

                if ($isActive) {
                    $activeCount++;
                }

                $slides[] = [
                    'id' => $slideId,
                    'is_active' => $isActive,
                    'eyebrow' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.eyebrow",
                        $rawSlide['eyebrow'] ?? null,
                        80,
                    ),
                    'title' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.title",
                        $rawSlide['title'] ?? null,
                        120,
                    ),
                    'title_highlight' => $this->validateNullableString(
                        $errors,
                        "{$itemPrefix}.title_highlight",
                        $rawSlide['title_highlight'] ?? null,
                        80,
                    ),
                    'subtitle' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.subtitle",
                        $rawSlide['subtitle'] ?? null,
                        400,
                    ),
                    'background_media_id' => $this->validateRequiredMediaId(
                        $errors,
                        "{$itemPrefix}.background_media_id",
                        $rawSlide['background_media_id'] ?? null,
                    ),
                    'background_alt' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.background_alt",
                        $rawSlide['background_alt'] ?? null,
                        255,
                    ),
                    'primary_cta' => $this->validateNullableCta(
                        $errors,
                        "{$itemPrefix}.primary_cta",
                        $rawSlide['primary_cta'] ?? null,
                    ),
                    'secondary_cta' => $this->validateNullableCta(
                        $errors,
                        "{$itemPrefix}.secondary_cta",
                        $rawSlide['secondary_cta'] ?? null,
                    ),
                ];
            }

            if ($count >= 1 && $activeCount < 1) {
                $errors["{$prefix}.slides"] = $this->msg(
                    'At least 1 hero slide must remain active.',
                );
            }
        }

        $sanitized = [
            'autoplay_ms' => is_int($autoplay) ? $autoplay : 4500,
            'show_code_panel' => $showCodePanel,
            'location_badge_label' => $locationBadgeLabel,
            'location_badge_url' => $locationBadgeUrl,
        ];

        if (array_key_exists('coordinate_lat', $data)) {
            $sanitized['coordinate_lat'] = $this->validateNullableString(
                $errors,
                "{$prefix}.coordinate_lat",
                $data['coordinate_lat'],
                30,
            );
        }

        if (array_key_exists('coordinate_lng', $data)) {
            $sanitized['coordinate_lng'] = $this->validateNullableString(
                $errors,
                "{$prefix}.coordinate_lng",
                $data['coordinate_lng'],
                30,
            );
        }

        if (array_key_exists('explore_label', $data)) {
            $sanitized['explore_label'] = $this->validateNullableString(
                $errors,
                "{$prefix}.explore_label",
                $data['explore_label'],
                60,
            );
        }

        if (array_key_exists('explore_url', $data)) {
            $sanitized['explore_url'] = $this->validateNullableSafeUrl(
                $errors,
                "{$prefix}.explore_url",
                $data['explore_url'],
                255,
            );
        }

        $sanitized['slides'] = $slides;

        return $sanitized;
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, mixed>  $data
     * @param  array<string, bool>  $seenUuids
     * @return array<string, mixed>
     */
    private function validateServices(
        array &$errors,
        string $prefix,
        array $data,
        array &$seenUuids,
    ): array {
        $this->rejectUnknownKeys($errors, $prefix, $data, [
            'title',
            'title_highlight',
            'description',
            'items',
        ]);

        $title = $this->validateRequiredString(
            $errors,
            "{$prefix}.title",
            $data['title'] ?? null,
            80,
        );
        $titleHighlight = $this->validateNullableString(
            $errors,
            "{$prefix}.title_highlight",
            $data['title_highlight'] ?? null,
            60,
        );
        $description = $this->validateNullableString(
            $errors,
            "{$prefix}.description",
            $data['description'] ?? null,
            300,
        );

        $items = $this->validateRepeatableList(
            $errors,
            "{$prefix}.items",
            $data['items'] ?? null,
            1,
            12,
            $seenUuids,
            function (
                array $rawItem,
                string $itemPrefix,
                string $validatedId,
            ) use (&$errors): array {
                $this->rejectUnknownKeys($errors, $itemPrefix, $rawItem, [
                    'id',
                    'is_active',
                    'icon',
                    'title',
                    'description',
                ]);

                return [
                    'id' => $validatedId,
                    'is_active' => $this->validateRequiredBool(
                        $errors,
                        "{$itemPrefix}.is_active",
                        $rawItem['is_active'] ?? null,
                    ),
                    'icon' => $this->validateEnumString(
                        $errors,
                        "{$itemPrefix}.icon",
                        $rawItem['icon'] ?? null,
                        self::SERVICE_ICONS,
                    ),
                    'title' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.title",
                        $rawItem['title'] ?? null,
                        100,
                    ),
                    'description' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.description",
                        $rawItem['description'] ?? null,
                        400,
                    ),
                ];
            },
        );

        return [
            'title' => $title,
            'title_highlight' => $titleHighlight,
            'description' => $description,
            'items' => $items,
        ];
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, mixed>  $data
     * @param  array<string, bool>  $seenUuids
     * @return array<string, mixed>
     */
    private function validateWorkProcess(
        array &$errors,
        string $prefix,
        array $data,
        array &$seenUuids,
    ): array {
        $this->rejectUnknownKeys($errors, $prefix, $data, [
            'title',
            'title_highlight',
            'description',
            'items',
        ]);

        $title = $this->validateRequiredString(
            $errors,
            "{$prefix}.title",
            $data['title'] ?? null,
            80,
        );
        $titleHighlight = $this->validateNullableString(
            $errors,
            "{$prefix}.title_highlight",
            $data['title_highlight'] ?? null,
            60,
        );
        $description = $this->validateNullableString(
            $errors,
            "{$prefix}.description",
            $data['description'] ?? null,
            300,
        );

        $items = $this->validateRepeatableList(
            $errors,
            "{$prefix}.items",
            $data['items'] ?? null,
            1,
            10,
            $seenUuids,
            function (
                array $rawItem,
                string $itemPrefix,
                string $validatedId,
            ) use (&$errors): array {
                $this->rejectUnknownKeys($errors, $itemPrefix, $rawItem, [
                    'id',
                    'is_active',
                    'icon',
                    'title',
                    'description',
                ]);

                return [
                    'id' => $validatedId,
                    'is_active' => $this->validateRequiredBool(
                        $errors,
                        "{$itemPrefix}.is_active",
                        $rawItem['is_active'] ?? null,
                    ),
                    'icon' => $this->validateEnumString(
                        $errors,
                        "{$itemPrefix}.icon",
                        $rawItem['icon'] ?? null,
                        self::WORK_PROCESS_ICONS,
                    ),
                    'title' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.title",
                        $rawItem['title'] ?? null,
                        100,
                    ),
                    'description' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.description",
                        $rawItem['description'] ?? null,
                        400,
                    ),
                ];
            },
        );

        return [
            'title' => $title,
            'title_highlight' => $titleHighlight,
            'description' => $description,
            'items' => $items,
        ];
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, mixed>  $data
     * @param  array<string, bool>  $seenUuids
     * @return array<string, mixed>
     */
    private function validateTechStack(
        array &$errors,
        string $prefix,
        array $data,
        array &$seenUuids,
    ): array {
        $this->rejectUnknownKeys($errors, $prefix, $data, [
            'title',
            'title_highlight',
            'description',
            'items',
        ]);

        $title = $this->validateRequiredString(
            $errors,
            "{$prefix}.title",
            $data['title'] ?? null,
            80,
        );
        $titleHighlight = $this->validateNullableString(
            $errors,
            "{$prefix}.title_highlight",
            $data['title_highlight'] ?? null,
            60,
        );
        $description = $this->validateNullableString(
            $errors,
            "{$prefix}.description",
            $data['description'] ?? null,
            300,
        );

        $items = $this->validateRepeatableList(
            $errors,
            "{$prefix}.items",
            $data['items'] ?? null,
            1,
            40,
            $seenUuids,
            function (
                array $rawItem,
                string $itemPrefix,
                string $validatedId,
            ) use (&$errors): array {
                $this->rejectUnknownKeys($errors, $itemPrefix, $rawItem, [
                    'id',
                    'is_active',
                    'name',
                    'icon_media_id',
                    'icon_alt',
                ]);

                return [
                    'id' => $validatedId,
                    'is_active' => $this->validateRequiredBool(
                        $errors,
                        "{$itemPrefix}.is_active",
                        $rawItem['is_active'] ?? null,
                    ),
                    'name' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.name",
                        $rawItem['name'] ?? null,
                        60,
                    ),
                    'icon_media_id' => $this->validateRequiredMediaId(
                        $errors,
                        "{$itemPrefix}.icon_media_id",
                        $rawItem['icon_media_id'] ?? null,
                    ),
                    'icon_alt' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.icon_alt",
                        $rawItem['icon_alt'] ?? null,
                        120,
                    ),
                ];
            },
        );

        return [
            'title' => $title,
            'title_highlight' => $titleHighlight,
            'description' => $description,
            'items' => $items,
        ];
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, mixed>  $data
     * @param  array<string, bool>  $seenUuids
     * @return array<string, mixed>
     */
    private function validatePortfolioProducts(
        array &$errors,
        string $prefix,
        array $data,
        array &$seenUuids,
    ): array {
        $this->rejectUnknownKeys($errors, $prefix, $data, [
            'title',
            'title_highlight',
            'description',
            'subheading',
            'items',
        ]);

        $title = $this->validateRequiredString(
            $errors,
            "{$prefix}.title",
            $data['title'] ?? null,
            80,
        );
        $titleHighlight = $this->validateNullableString(
            $errors,
            "{$prefix}.title_highlight",
            $data['title_highlight'] ?? null,
            60,
        );
        $description = $this->validateNullableString(
            $errors,
            "{$prefix}.description",
            $data['description'] ?? null,
            300,
        );
        $subheading = $this->validateNullableString(
            $errors,
            "{$prefix}.subheading",
            $data['subheading'] ?? null,
            80,
        );

        $items = $this->validateRepeatableList(
            $errors,
            "{$prefix}.items",
            $data['items'] ?? null,
            1,
            16,
            $seenUuids,
            function (
                array $rawItem,
                string $itemPrefix,
                string $validatedId,
            ) use (&$errors): array {
                $this->rejectUnknownKeys($errors, $itemPrefix, $rawItem, [
                    'id',
                    'is_active',
                    'category',
                    'title',
                    'description',
                    'thumbnail_media_id',
                    'thumbnail_alt',
                    'url',
                ]);

                $thumbId = $this->validateNullableMediaId(
                    $errors,
                    "{$itemPrefix}.thumbnail_media_id",
                    $rawItem['thumbnail_media_id'] ?? null,
                );
                $thumbAlt =
                    $thumbId !== null
                        ? $this->validateRequiredString(
                            $errors,
                            "{$itemPrefix}.thumbnail_alt",
                            $rawItem['thumbnail_alt'] ?? null,
                            255,
                        )
                        : $this->validateNullableString(
                            $errors,
                            "{$itemPrefix}.thumbnail_alt",
                            $rawItem['thumbnail_alt'] ?? null,
                            255,
                        );

                return [
                    'id' => $validatedId,
                    'is_active' => $this->validateRequiredBool(
                        $errors,
                        "{$itemPrefix}.is_active",
                        $rawItem['is_active'] ?? null,
                    ),
                    'category' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.category",
                        $rawItem['category'] ?? null,
                        80,
                    ),
                    'title' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.title",
                        $rawItem['title'] ?? null,
                        100,
                    ),
                    'description' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.description",
                        $rawItem['description'] ?? null,
                        400,
                    ),
                    'thumbnail_media_id' => $thumbId,
                    'thumbnail_alt' => $thumbAlt,
                    'url' => $this->validateNullableSafeUrl(
                        $errors,
                        "{$itemPrefix}.url",
                        $rawItem['url'] ?? null,
                        255,
                    ),
                ];
            },
        );

        return [
            'title' => $title,
            'title_highlight' => $titleHighlight,
            'description' => $description,
            'subheading' => $subheading,
            'items' => $items,
        ];
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, mixed>  $data
     * @param  array<string, bool>  $seenUuids
     * @return array<string, mixed>
     */
    private function validateClients(
        array &$errors,
        string $prefix,
        bool $isVisible,
        array $data,
        array &$seenUuids,
    ): array {
        $this->rejectUnknownKeys($errors, $prefix, $data, [
            'title',
            'title_highlight',
            'description',
            'items',
        ]);

        $title = $this->validateRequiredString(
            $errors,
            "{$prefix}.title",
            $data['title'] ?? null,
            80,
        );
        $titleHighlight = $this->validateNullableString(
            $errors,
            "{$prefix}.title_highlight",
            $data['title_highlight'] ?? null,
            60,
        );
        $description = $this->validateNullableString(
            $errors,
            "{$prefix}.description",
            $data['description'] ?? null,
            300,
        );

        $minItems = $isVisible ? 1 : 0;
        $items = $this->validateRepeatableList(
            $errors,
            "{$prefix}.items",
            $data['items'] ?? null,
            $minItems,
            24,
            $seenUuids,
            function (
                array $rawItem,
                string $itemPrefix,
                string $validatedId,
            ) use (&$errors): array {
                $this->rejectUnknownKeys($errors, $itemPrefix, $rawItem, [
                    'id',
                    'is_active',
                    'name',
                    'logo_media_id',
                    'logo_alt',
                    'url',
                ]);

                return [
                    'id' => $validatedId,
                    'is_active' => $this->validateRequiredBool(
                        $errors,
                        "{$itemPrefix}.is_active",
                        $rawItem['is_active'] ?? null,
                    ),
                    'name' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.name",
                        $rawItem['name'] ?? null,
                        80,
                    ),
                    'logo_media_id' => $this->validateRequiredMediaId(
                        $errors,
                        "{$itemPrefix}.logo_media_id",
                        $rawItem['logo_media_id'] ?? null,
                    ),
                    'logo_alt' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.logo_alt",
                        $rawItem['logo_alt'] ?? null,
                        120,
                    ),
                    'url' => $this->validateNullableSafeUrl(
                        $errors,
                        "{$itemPrefix}.url",
                        $rawItem['url'] ?? null,
                        255,
                    ),
                ];
            },
        );

        return [
            'title' => $title,
            'title_highlight' => $titleHighlight,
            'description' => $description,
            'items' => $items,
        ];
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, mixed>  $data
     * @param  array<string, bool>  $seenUuids
     * @return array<string, mixed>
     */
    private function validateAdvantages(
        array &$errors,
        string $prefix,
        array $data,
        array &$seenUuids,
    ): array {
        $this->rejectUnknownKeys($errors, $prefix, $data, [
            'title',
            'title_highlight',
            'description',
            'items',
        ]);

        $title = $this->validateRequiredString(
            $errors,
            "{$prefix}.title",
            $data['title'] ?? null,
            80,
        );
        $titleHighlight = $this->validateNullableString(
            $errors,
            "{$prefix}.title_highlight",
            $data['title_highlight'] ?? null,
            60,
        );
        $description = $this->validateNullableString(
            $errors,
            "{$prefix}.description",
            $data['description'] ?? null,
            300,
        );

        $items = $this->validateRepeatableList(
            $errors,
            "{$prefix}.items",
            $data['items'] ?? null,
            1,
            12,
            $seenUuids,
            function (
                array $rawItem,
                string $itemPrefix,
                string $validatedId,
            ) use (&$errors): array {
                $this->rejectUnknownKeys($errors, $itemPrefix, $rawItem, [
                    'id',
                    'is_active',
                    'title',
                    'description',
                ]);

                return [
                    'id' => $validatedId,
                    'is_active' => $this->validateRequiredBool(
                        $errors,
                        "{$itemPrefix}.is_active",
                        $rawItem['is_active'] ?? null,
                    ),
                    'title' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.title",
                        $rawItem['title'] ?? null,
                        100,
                    ),
                    'description' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.description",
                        $rawItem['description'] ?? null,
                        400,
                    ),
                ];
            },
        );

        return [
            'title' => $title,
            'title_highlight' => $titleHighlight,
            'description' => $description,
            'items' => $items,
        ];
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function validateCtaSection(
        array &$errors,
        string $prefix,
        array $data,
    ): array {
        $this->rejectUnknownKeys($errors, $prefix, $data, [
            'heading',
            'description',
            'button_label',
            'button_url',
        ]);

        return [
            'heading' => $this->validateRequiredString(
                $errors,
                "{$prefix}.heading",
                $data['heading'] ?? null,
                120,
            ),
            'description' => $this->validateNullableString(
                $errors,
                "{$prefix}.description",
                $data['description'] ?? null,
                400,
            ),
            'button_label' => $this->validateRequiredString(
                $errors,
                "{$prefix}.button_label",
                $data['button_label'] ?? null,
                40,
            ),
            'button_url' => $this->validateRequiredSafeUrl(
                $errors,
                "{$prefix}.button_url",
                $data['button_url'] ?? null,
                255,
            ),
        ];
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function validateAboutHero(
        array &$errors,
        string $prefix,
        array $data,
    ): array {
        $this->rejectUnknownKeys($errors, $prefix, $data, [
            'title',
            'subtitle',
            'background_media_id',
            'background_alt',
        ]);

        return [
            'title' => $this->validateRequiredString(
                $errors,
                "{$prefix}.title",
                $data['title'] ?? null,
                100,
            ),
            'subtitle' => $this->validateRequiredString(
                $errors,
                "{$prefix}.subtitle",
                $data['subtitle'] ?? null,
                300,
            ),
            'background_media_id' => $this->validateRequiredMediaId(
                $errors,
                "{$prefix}.background_media_id",
                $data['background_media_id'] ?? null,
            ),
            'background_alt' => $this->validateRequiredString(
                $errors,
                "{$prefix}.background_alt",
                $data['background_alt'] ?? null,
                255,
            ),
        ];
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function validateStudioIntro(
        array &$errors,
        string $prefix,
        array $data,
    ): array {
        $this->rejectUnknownKeys($errors, $prefix, $data, [
            'section_title',
            'section_title_highlight',
            'section_description',
            'intro_heading',
            'intro_highlight',
            'body_html',
            'image_media_id',
            'image_alt',
        ]);

        return [
            'section_title' => $this->validateRequiredString(
                $errors,
                "{$prefix}.section_title",
                $data['section_title'] ?? null,
                100,
            ),
            'section_title_highlight' => $this->validateNullableString(
                $errors,
                "{$prefix}.section_title_highlight",
                $data['section_title_highlight'] ?? null,
                60,
            ),
            'section_description' => $this->validateNullableString(
                $errors,
                "{$prefix}.section_description",
                $data['section_description'] ?? null,
                300,
            ),
            'intro_heading' => $this->validateRequiredString(
                $errors,
                "{$prefix}.intro_heading",
                $data['intro_heading'] ?? null,
                80,
            ),
            'intro_highlight' => $this->validateNullableString(
                $errors,
                "{$prefix}.intro_highlight",
                $data['intro_highlight'] ?? null,
                60,
            ),
            'body_html' => $this->validateRequiredRichText(
                $errors,
                "{$prefix}.body_html",
                $data['body_html'] ?? null,
                5000,
                RestrictedHtmlSanitizer::MODE_BLOCK,
            ),
            'image_media_id' => $this->validateRequiredMediaId(
                $errors,
                "{$prefix}.image_media_id",
                $data['image_media_id'] ?? null,
            ),
            'image_alt' => $this->validateRequiredString(
                $errors,
                "{$prefix}.image_alt",
                $data['image_alt'] ?? null,
                255,
            ),
        ];
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, mixed>  $data
     * @param  array<string, bool>  $seenUuids
     * @return array<string, mixed>
     */
    private function validateVisionMission(
        array &$errors,
        string $prefix,
        array $data,
        array &$seenUuids,
    ): array {
        $this->rejectUnknownKeys($errors, $prefix, $data, [
            'title',
            'title_highlight',
            'description',
            'vision_title',
            'vision_icon',
            'vision_text',
            'mission_title',
            'mission_icon',
            'mission_items',
        ]);

        $missionItems = $this->validateRepeatableList(
            $errors,
            "{$prefix}.mission_items",
            $data['mission_items'] ?? null,
            1,
            10,
            $seenUuids,
            function (
                array $rawItem,
                string $itemPrefix,
                string $validatedId,
            ) use (&$errors): array {
                $this->rejectUnknownKeys($errors, $itemPrefix, $rawItem, [
                    'id',
                    'is_active',
                    'text_html',
                ]);

                return [
                    'id' => $validatedId,
                    'is_active' => $this->validateRequiredBool(
                        $errors,
                        "{$itemPrefix}.is_active",
                        $rawItem['is_active'] ?? null,
                    ),
                    'text_html' => $this->validateRequiredRichText(
                        $errors,
                        "{$itemPrefix}.text_html",
                        $rawItem['text_html'] ?? null,
                        500,
                        RestrictedHtmlSanitizer::MODE_INLINE,
                    ),
                ];
            },
        );

        return [
            'title' => $this->validateRequiredString(
                $errors,
                "{$prefix}.title",
                $data['title'] ?? null,
                80,
            ),
            'title_highlight' => $this->validateNullableString(
                $errors,
                "{$prefix}.title_highlight",
                $data['title_highlight'] ?? null,
                60,
            ),
            'description' => $this->validateNullableString(
                $errors,
                "{$prefix}.description",
                $data['description'] ?? null,
                300,
            ),
            'vision_title' => $this->validateRequiredString(
                $errors,
                "{$prefix}.vision_title",
                $data['vision_title'] ?? null,
                60,
            ),
            'vision_icon' => $this->validateEnumString(
                $errors,
                "{$prefix}.vision_icon",
                $data['vision_icon'] ?? null,
                self::VISION_ICONS,
            ),
            'vision_text' => $this->validateRequiredString(
                $errors,
                "{$prefix}.vision_text",
                $data['vision_text'] ?? null,
                1000,
            ),
            'mission_title' => $this->validateRequiredString(
                $errors,
                "{$prefix}.mission_title",
                $data['mission_title'] ?? null,
                60,
            ),
            'mission_icon' => $this->validateEnumString(
                $errors,
                "{$prefix}.mission_icon",
                $data['mission_icon'] ?? null,
                self::MISSION_ICONS,
            ),
            'mission_items' => $missionItems,
        ];
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, mixed>  $data
     * @param  array<string, bool>  $seenUuids
     * @return array<string, mixed>
     */
    private function validateCompanyValues(
        array &$errors,
        string $prefix,
        array $data,
        array &$seenUuids,
    ): array {
        $this->rejectUnknownKeys($errors, $prefix, $data, [
            'title',
            'title_highlight',
            'description',
            'items',
            'photos',
        ]);

        $title = $this->validateRequiredString(
            $errors,
            "{$prefix}.title",
            $data['title'] ?? null,
            80,
        );
        $titleHighlight = $this->validateNullableString(
            $errors,
            "{$prefix}.title_highlight",
            $data['title_highlight'] ?? null,
            60,
        );
        $description = $this->validateNullableString(
            $errors,
            "{$prefix}.description",
            $data['description'] ?? null,
            300,
        );

        $items = $this->validateRepeatableList(
            $errors,
            "{$prefix}.items",
            $data['items'] ?? null,
            1,
            12,
            $seenUuids,
            function (
                array $rawItem,
                string $itemPrefix,
                string $validatedId,
            ) use (&$errors): array {
                $this->rejectUnknownKeys($errors, $itemPrefix, $rawItem, [
                    'id',
                    'is_active',
                    'label',
                    'description',
                ]);

                return [
                    'id' => $validatedId,
                    'is_active' => $this->validateRequiredBool(
                        $errors,
                        "{$itemPrefix}.is_active",
                        $rawItem['is_active'] ?? null,
                    ),
                    'label' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.label",
                        $rawItem['label'] ?? null,
                        60,
                    ),
                    'description' => $this->validateRequiredString(
                        $errors,
                        "{$itemPrefix}.description",
                        $rawItem['description'] ?? null,
                        300,
                    ),
                ];
            },
        );

        $photos = $this->validateRepeatableList(
            $errors,
            "{$prefix}.photos",
            $data['photos'] ?? null,
            0,
            4,
            $seenUuids,
            function (
                array $rawPhoto,
                string $photoPrefix,
                string $validatedId,
            ) use (&$errors): array {
                $this->rejectUnknownKeys($errors, $photoPrefix, $rawPhoto, [
                    'id',
                    'is_active',
                    'media_id',
                    'alt',
                ]);

                return [
                    'id' => $validatedId,
                    'is_active' => $this->validateRequiredBool(
                        $errors,
                        "{$photoPrefix}.is_active",
                        $rawPhoto['is_active'] ?? null,
                    ),
                    'media_id' => $this->validateRequiredMediaId(
                        $errors,
                        "{$photoPrefix}.media_id",
                        $rawPhoto['media_id'] ?? null,
                    ),
                    'alt' => $this->validateRequiredString(
                        $errors,
                        "{$photoPrefix}.alt",
                        $rawPhoto['alt'] ?? null,
                        255,
                    ),
                ];
            },
        );

        return [
            'title' => $title,
            'title_highlight' => $titleHighlight,
            'description' => $description,
            'items' => $items,
            'photos' => $photos,
        ];
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function validateContact(
        array &$errors,
        string $prefix,
        array $data,
    ): array {
        $this->rejectUnknownKeys($errors, $prefix, $data, [
            'front_title',
            'focus_label',
            'focus_text',
            'open_form_label',
            'form_title',
            'submit_label',
            'form_note',
            'show_map',
        ]);

        return [
            'front_title' => $this->validateRequiredString(
                $errors,
                "{$prefix}.front_title",
                $data['front_title'] ?? null,
                80,
            ),
            'focus_label' => $this->validateRequiredString(
                $errors,
                "{$prefix}.focus_label",
                $data['focus_label'] ?? null,
                40,
            ),
            'focus_text' => $this->validateRequiredString(
                $errors,
                "{$prefix}.focus_text",
                $data['focus_text'] ?? null,
                200,
            ),
            'open_form_label' => $this->validateRequiredString(
                $errors,
                "{$prefix}.open_form_label",
                $data['open_form_label'] ?? null,
                40,
            ),
            'form_title' => $this->validateRequiredString(
                $errors,
                "{$prefix}.form_title",
                $data['form_title'] ?? null,
                80,
            ),
            'submit_label' => $this->validateRequiredString(
                $errors,
                "{$prefix}.submit_label",
                $data['submit_label'] ?? null,
                40,
            ),
            'form_note' => $this->validateNullableString(
                $errors,
                "{$prefix}.form_note",
                $data['form_note'] ?? null,
                240,
            ),
            'show_map' => $this->validateRequiredBool(
                $errors,
                "{$prefix}.show_map",
                $data['show_map'] ?? null,
            ),
        ];
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function validateTextImage(
        array &$errors,
        string $prefix,
        string $layout,
        array $data,
    ): array {
        $this->rejectUnknownKeys($errors, $prefix, $data, [
            'heading',
            'heading_highlight',
            'body_html',
            'media_id',
            'media_alt',
            'cta',
        ]);

        $mediaId =
            $layout !== 'text_only'
                ? $this->validateRequiredMediaId(
                    $errors,
                    "{$prefix}.media_id",
                    $data['media_id'] ?? null,
                )
                : $this->validateNullableMediaId(
                    $errors,
                    "{$prefix}.media_id",
                    $data['media_id'] ?? null,
                );

        $mediaAlt =
            $mediaId !== null
                ? $this->validateRequiredString(
                    $errors,
                    "{$prefix}.media_alt",
                    $data['media_alt'] ?? null,
                    255,
                )
                : $this->validateNullableString(
                    $errors,
                    "{$prefix}.media_alt",
                    $data['media_alt'] ?? null,
                    255,
                );

        return [
            'heading' => $this->validateRequiredString(
                $errors,
                "{$prefix}.heading",
                $data['heading'] ?? null,
                120,
            ),
            'heading_highlight' => $this->validateNullableString(
                $errors,
                "{$prefix}.heading_highlight",
                $data['heading_highlight'] ?? null,
                60,
            ),
            'body_html' => $this->validateRequiredRichText(
                $errors,
                "{$prefix}.body_html",
                $data['body_html'] ?? null,
                5000,
                RestrictedHtmlSanitizer::MODE_BLOCK,
            ),
            'media_id' => $mediaId,
            'media_alt' => $mediaAlt,
            'cta' => $this->validateNullableCta(
                $errors,
                "{$prefix}.cta",
                $data['cta'] ?? null,
            ),
        ];
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, bool>  $seenUuids
     * @param  callable(array<string, mixed>, string, string): array<string, mixed>  $itemCallback
     * @return list<array<string, mixed>>
     */
    private function validateRepeatableList(
        array &$errors,
        string $listPath,
        mixed $rawList,
        int $min,
        int $max,
        array &$seenUuids,
        callable $itemCallback,
    ): array {
        if (! is_array($rawList) || ! array_is_list($rawList)) {
            $errors[$listPath] = $this->msg(
                'This list must be an ordered array.',
            );

            return [];
        }

        $count = count($rawList);

        if ($count < $min || $count > $max) {
            $errors[$listPath] = $this->msg(
                'This list must contain between :min and :max items.',
                [
                    'min' => $min,
                    'max' => $max,
                ],
            );
        }

        $sanitized = [];

        foreach ($rawList as $idx => $rawItem) {
            $itemPrefix = "{$listPath}.{$idx}";

            if (! $this->isJsonObject($rawItem)) {
                $errors[$itemPrefix] = $this->msg(
                    'Each item must be a valid object.',
                );

                continue;
            }

            /** @var array<string, mixed> $rawItem */
            $validatedId = $this->validateUuidV4(
                $errors,
                "{$itemPrefix}.id",
                $rawItem['id'] ?? null,
                $seenUuids,
            );
            $sanitized[] = $itemCallback($rawItem, $itemPrefix, $validatedId);
        }

        return $sanitized;
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<string, bool>  $seenIds
     */
    private function validateUuidV4(
        array &$errors,
        string $path,
        mixed $value,
        array &$seenIds,
    ): string {
        if (
            ! is_string($value) ||
            preg_match(self::UUID_V4_REGEX, $value) !== 1
        ) {
            $errors[$path] = $this->msg(
                'A valid UUID v4 identifier is required.',
            );

            return '';
        }

        $normalized = strtolower($value);

        if (isset($seenIds[$normalized])) {
            $errors[$path] = $this->msg(
                'Duplicate UUID v4 identifiers are not allowed.',
            );

            return '';
        }

        $seenIds[$normalized] = true;

        return $value;
    }

    /**
     * @param  array<string, string>  $errors
     */
    private function validateRequiredBool(
        array &$errors,
        string $path,
        mixed $value,
    ): bool {
        if (! is_bool($value)) {
            $errors[$path] = $this->msg('This field must be a boolean value.');

            return false;
        }

        return $value;
    }

    /**
     * @param  array<string, string>  $errors
     */
    private function validateRequiredString(
        array &$errors,
        string $path,
        mixed $value,
        int $maxLength,
    ): string {
        if (
            ! is_string($value) ||
            str_contains($value, "\0") ||
            trim($value) === ''
        ) {
            $errors[$path] = $this->msg('This field is required.');

            return '';
        }

        if (mb_strlen($value, 'UTF-8') > $maxLength) {
            $errors[$path] = $this->msg(
                'This field may not exceed :max characters.',
                ['max' => $maxLength],
            );

            return '';
        }

        return $value;
    }

    /**
     * @param  array<string, string>  $errors
     */
    private function validateNullableString(
        array &$errors,
        string $path,
        mixed $value,
        int $maxLength,
    ): ?string {
        if ($value === null) {
            return null;
        }

        if (! is_string($value) || str_contains($value, "\0")) {
            $errors[$path] = $this->msg('This field must be a valid string.');

            return null;
        }

        if (mb_strlen($value, 'UTF-8') > $maxLength) {
            $errors[$path] = $this->msg(
                'This field may not exceed :max characters.',
                ['max' => $maxLength],
            );

            return null;
        }

        return $value;
    }

    /**
     * @param  array<string, string>  $errors
     */
    private function validateRequiredSafeUrl(
        array &$errors,
        string $path,
        mixed $value,
        int $maxLength,
    ): string {
        if (! is_string($value)) {
            $errors[$path] = $this->msg('A valid URL is required.');

            return '';
        }

        if (SafeUrl::hasControlCharacter($value)) {
            $errors[$path] = $this->msg(
                'The URL must use /, #anchor, https://, http://, mailto:, or tel:.',
            );

            return '';
        }

        $trimmed = trim($value);

        if ($trimmed === '') {
            $errors[$path] = $this->msg('A valid URL is required.');

            return '';
        }

        if (mb_strlen($trimmed, 'UTF-8') > $maxLength) {
            $errors[$path] = $this->msg(
                'This URL may not exceed :max characters.',
                ['max' => $maxLength],
            );

            return '';
        }

        if (! SafeUrl::isValid($trimmed)) {
            $errors[$path] = $this->msg(
                'The URL must use /, #anchor, https://, http://, mailto:, or tel:.',
            );

            return '';
        }

        return $trimmed;
    }

    /**
     * @param  array<string, string>  $errors
     */
    private function validateNullableSafeUrl(
        array &$errors,
        string $path,
        mixed $value,
        int $maxLength,
    ): ?string {
        if ($value === null) {
            return null;
        }

        if (! is_string($value)) {
            $errors[$path] = $this->msg(
                'This field must be a valid URL string.',
            );

            return null;
        }

        if (SafeUrl::hasControlCharacter($value)) {
            $errors[$path] = $this->msg(
                'The URL must use /, #anchor, https://, http://, mailto:, or tel:.',
            );

            return null;
        }

        $trimmed = trim($value);

        if ($trimmed === '') {
            return null;
        }

        if (mb_strlen($trimmed, 'UTF-8') > $maxLength) {
            $errors[$path] = $this->msg(
                'This URL may not exceed :max characters.',
                ['max' => $maxLength],
            );

            return null;
        }

        if (! SafeUrl::isValid($trimmed)) {
            $errors[$path] = $this->msg(
                'The URL must use /, #anchor, https://, http://, mailto:, or tel:.',
            );

            return null;
        }

        return $trimmed;
    }

    /**
     * @param  array<string, string>  $errors
     * @return array{label: string, url: string}|null
     */
    private function validateNullableCta(
        array &$errors,
        string $path,
        mixed $value,
    ): ?array {
        if ($value === null) {
            return null;
        }

        if (! $this->isJsonObject($value)) {
            $errors[$path] = $this->msg(
                'CTA configuration must be an object or null.',
            );

            return null;
        }

        /** @var array<string, mixed> $value */
        $this->rejectUnknownKeys($errors, $path, $value, ['label', 'url']);

        return [
            'label' => $this->validateRequiredString(
                $errors,
                "{$path}.label",
                $value['label'] ?? null,
                40,
            ),
            'url' => $this->validateRequiredSafeUrl(
                $errors,
                "{$path}.url",
                $value['url'] ?? null,
                255,
            ),
        ];
    }

    /**
     * @param  array<string, string>  $errors
     */
    private function validateRequiredRichText(
        array &$errors,
        string $path,
        mixed $value,
        int $maxLength,
        string $mode,
    ): string {
        if (! is_string($value) || str_contains($value, "\0")) {
            $errors[$path] = $this->msg('This field is required.');

            return '';
        }

        $sanitized = $this->htmlSanitizer->sanitize($value, $mode);

        if (
            $sanitized === '' ||
            $this->htmlSanitizer->extractReadableText($sanitized) === ''
        ) {
            $errors[$path] = $this->msg(
                'This field must contain readable text.',
            );

            return '';
        }

        if (mb_strlen($sanitized, 'UTF-8') > $maxLength) {
            $errors[$path] = $this->msg(
                'This field may not exceed :max characters after sanitization.',
                ['max' => $maxLength],
            );

            return '';
        }

        return $sanitized;
    }

    /**
     * @param  array<string, string>  $errors
     */
    private function validateRequiredMediaId(
        array &$errors,
        string $path,
        mixed $value,
    ): int {
        if (! is_int($value) || $value <= 0) {
            $errors[$path] = $this->msg('Please select a valid media asset.');

            return 0;
        }

        return $value;
    }

    /**
     * @param  array<string, string>  $errors
     */
    private function validateNullableMediaId(
        array &$errors,
        string $path,
        mixed $value,
    ): ?int {
        if ($value === null) {
            return null;
        }

        if (! is_int($value) || $value <= 0) {
            $errors[$path] = $this->msg(
                'The selected media asset identifier is invalid.',
            );

            return null;
        }

        return $value;
    }

    /**
     * @param  array<string, string>  $errors
     * @param  list<string>  $allowed
     */
    private function validateEnumString(
        array &$errors,
        string $path,
        mixed $value,
        array $allowed,
    ): string {
        if (! is_string($value) || ! in_array($value, $allowed, true)) {
            $errors[$path] = $this->msg('The selected option is invalid.');

            return '';
        }

        return $value;
    }

    /**
     * @param  array<string, string>  $errors
     * @param  array<array-key, mixed>  $object
     * @param  list<string>  $allowedKeys
     */
    private function rejectUnknownKeys(
        array &$errors,
        string $prefix,
        array $object,
        array $allowedKeys,
    ): void {
        foreach ($object as $key => $_value) {
            if (! is_string($key) || ! in_array($key, $allowedKeys, true)) {
                $errors["{$prefix}.{$key}"] = $this->msg(
                    'This field is not allowed in the page schema.',
                );
            }
        }
    }

    private function isJsonObject(mixed $value): bool
    {
        return is_array($value) && ($value === [] || ! array_is_list($value));
    }

    /**
     * @param  array<string, int|string>  $replace
     */
    private function msg(string $key, array $replace = []): string
    {
        $translated = __($key, $replace);

        return is_string($translated) ? $translated : $key;
    }
}
