<?php

use App\Exceptions\MediaInUseException;
use App\Models\ContentDocument;
use App\Models\ContentSnapshot;
use App\Models\Media;
use App\Models\User;
use App\Services\MediaService;
use App\Services\PageContentSnapshotService;
use App\Services\PageContentValidator;
use Database\Seeders\CmsContentSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Helper to fetch the current draft payload and concurrency token via PageManagementController::edit logic.
 *
 * @return array{draft: ContentSnapshot, token: string, content: array<string, mixed>}
 */
function loadDraftWithToken(string $pageKey): array
{
    $document = ContentDocument::query()
        ->where('key', $pageKey)
        ->where('type', ContentDocument::TYPE_PAGE)
        ->firstOrFail();

    $draft = ContentSnapshot::query()
        ->where('document_id', $document->id)
        ->where('state', ContentSnapshot::STATE_DRAFT)
        ->firstOrFail();

    /** @var PageContentSnapshotService $service */
    $service = app(PageContentSnapshotService::class);

    return [
        'draft' => $draft,
        'token' => $service->computeConcurrencyToken($draft),
        'content' => $draft->content,
    ];
}

test(
    'guests, unverified users, invalid page keys, and missing documents or drafts are handled securely',
    function (): void {
        foreach (ContentDocument::PAGE_KEYS as $key) {
            $this->put(
                route('admin.pages.draft.update', $key),
                [],
            )->assertRedirect(route('login'));
        }

        $unverified = User::factory()->unverified()->create();

        foreach (ContentDocument::PAGE_KEYS as $key) {
            $this->actingAs($unverified)
                ->put(route('admin.pages.draft.update', $key), [])
                ->assertRedirect(route('verification.notice'));
        }

        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->put('/admin/pages/site_settings/draft', [
                'concurrency_token' => 'x',
                'content' => [],
            ])
            ->assertNotFound();

        $this->actingAs($admin)
            ->put('/admin/pages/non-existent/draft', [
                'concurrency_token' => 'x',
                'content' => [],
            ])
            ->assertNotFound();

        // Missing content_documents row must return 404 without creating any rows.
        $this->actingAs($admin)
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_HOME),
                [
                    'concurrency_token' => 'missing-doc',
                    'content' => [],
                ],
            )
            ->assertNotFound();

        // Document without draft snapshot must also return 404 without creating draft rows.
        $contactDoc = ContentDocument::query()->create([
            'key' => ContentDocument::KEY_CONTACT,
            'type' => ContentDocument::TYPE_PAGE,
        ]);
        ContentSnapshot::query()->create([
            'document_id' => $contactDoc->id,
            'state' => ContentSnapshot::STATE_PUBLISHED,
            'content' => [
                'schema_version' => 1,
                'seo' => ['title' => 'x', 'description' => 'y'],
                'page_subtitle' => 'z',
                'sections' => [],
            ],
            'published_at' => now(),
        ]);

        $this->actingAs($admin)
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_CONTACT),
                [
                    'concurrency_token' => 'missing-draft',
                    'content' => [],
                ],
            )
            ->assertNotFound();

        expect(ContentDocument::query()->count())
            ->toBe(1)
            ->and(ContentSnapshot::query()->count())
            ->toBe(1);
    },
);

test(
    'seeded home, about, and contact payloads round-trip canonically without false unpublished changes',
    function (): void {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create(['name' => 'Canonical Checker']);

        /** @var PageContentSnapshotService $service */
        $service = app(PageContentSnapshotService::class);

        foreach (ContentDocument::PAGE_KEYS as $key) {
            [
                'draft' => $draftBefore,
                'token' => $tokenBefore,
                'content' => $contentBefore,
            ] = loadDraftWithToken($key);
            $published = ContentSnapshot::query()
                ->where('document_id', $draftBefore->document_id)
                ->where('state', ContentSnapshot::STATE_PUBLISHED)
                ->firstOrFail();

            expect(
                $service->hasUnpublishedChanges($draftBefore, $published),
            )->toBeFalse();

            $this->actingAs($admin)
                ->from(route('admin.pages.edit', $key))
                ->put(route('admin.pages.draft.update', $key), [
                    'concurrency_token' => $tokenBefore,
                    'content' => $contentBefore,
                ])
                ->assertRedirect(route('admin.pages.edit', $key))
                ->assertSessionHasNoErrors();

            ['draft' => $draftAfter] = loadDraftWithToken($key);

            expect($draftAfter->content)
                ->toBe($published->content)
                ->and($service->hasUnpublishedChanges($draftAfter, $published))
                ->toBeFalse();

            $this->actingAs($admin)
                ->get(route('admin.pages.edit', $key))
                ->assertOk()
                ->assertInertia(
                    fn (Assert $page) => $page->where(
                        'page.has_unpublished_changes',
                        false,
                    ),
                );
        }

        $this->actingAs($admin)
            ->get(route('admin.pages.index'))
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page
                    ->where('pages.0.has_unpublished_changes', false)
                    ->where('pages.1.has_unpublished_changes', false)
                    ->where('pages.2.has_unpublished_changes', false),
            );
    },
);

test(
    'seeded home, about, and contact payloads save draft edits and preserve published snapshot isolation',
    function (): void {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create(['name' => 'CMS Maintainer']);

        foreach (ContentDocument::PAGE_KEYS as $key) {
            [
                'draft' => $draftBefore,
                'token' => $tokenBefore,
                'content' => $content,
            ] = loadDraftWithToken($key);
            $publishedBefore = ContentSnapshot::query()
                ->where('document_id', $draftBefore->document_id)
                ->where('state', ContentSnapshot::STATE_PUBLISHED)
                ->firstOrFail();

            $publishedBeforeContent = $publishedBefore->content;
            $publishedBeforeAt = $publishedBefore->published_at?->toISOString();
            $publishedBeforeMedia = $publishedBefore
                ->media()
                ->pluck('media.id')
                ->sort()
                ->values()
                ->all();

            $updatedContent = $content;
            $updatedContent['seo']['title'] = "DRAFT_ONLY_TITLE_{$key}";
            $updatedContent['page_subtitle'] = "Draft Sub {$key}";

            $response = $this->actingAs($admin)
                ->from(route('admin.pages.edit', $key))
                ->put(route('admin.pages.draft.update', $key), [
                    'concurrency_token' => $tokenBefore,
                    'content' => $updatedContent,
                    // Attempt mass-assignment forgery at request root:
                    'state' => ContentSnapshot::STATE_PUBLISHED,
                    'document_id' => 999999,
                    'updated_by' => 999999,
                    'published_at' => now()->toDateTimeString(),
                ]);

            $response->assertRedirect(route('admin.pages.edit', $key));
            $response->assertSessionHasNoErrors();

            [
                'draft' => $draftAfter,
                'token' => $tokenAfter,
            ] = loadDraftWithToken($key);

            expect($draftAfter->state)
                ->toBe(ContentSnapshot::STATE_DRAFT)
                ->and($draftAfter->updated_by)
                ->toBe($admin->id)
                ->and($draftAfter->published_at)
                ->toBeNull()
                ->and($draftAfter->content['seo']['title'])
                ->toBe("DRAFT_ONLY_TITLE_{$key}")
                ->and($draftAfter->content['page_subtitle'])
                ->toBe("Draft Sub {$key}")
                ->and($tokenAfter)
                ->not->toBe($tokenBefore);

            // Verify Inertia response after following redirect carries new token and toast.
            $this->actingAs($admin)
                ->get(route('admin.pages.edit', $key))
                ->assertOk()
                ->assertInertia(
                    fn (Assert $page) => $page
                        ->where('draft.concurrency_token', $tokenAfter)
                        ->where('draft.updated_by', 'CMS Maintainer')
                        ->where(
                            'draft.content.seo.title',
                            "DRAFT_ONLY_TITLE_{$key}",
                        )
                        ->where('page.has_unpublished_changes', true),
                );

            $publishedAfter = $publishedBefore->fresh();
            expect($publishedAfter)
                ->not->toBeNull()
                ->and($publishedAfter->content)
                ->toBe($publishedBeforeContent)
                ->and($publishedAfter->published_at?->toISOString())
                ->toBe($publishedBeforeAt)
                ->and(
                    $publishedAfter
                        ->media()
                        ->pluck('media.id')
                        ->sort()
                        ->values()
                        ->all(),
                )
                ->toBe($publishedBeforeMedia);
        }

        // Public routes must never expose saved draft titles.
        $this->get(route('home'))
            ->assertOk()
            ->assertDontSee('DRAFT_ONLY_TITLE_home');
        $this->get(route('about'))
            ->assertOk()
            ->assertDontSee('DRAFT_ONLY_TITLE_about');
        $this->get(route('contact'))
            ->assertOk()
            ->assertDontSee('DRAFT_ONLY_TITLE_contact');
    },
);

test(
    'stale concurrency token is rejected without overwriting newer draft changes even within the same second',
    function (): void {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $adminOne = User::factory()->create(['name' => 'Admin One']);
        $adminTwo = User::factory()->create(['name' => 'Admin Two']);

        $this->travelTo(now()->startOfSecond());

        [
            'token' => $tokenOne,
            'content' => $initialContent,
        ] = loadDraftWithToken(ContentDocument::KEY_HOME);

        $firstEdit = $initialContent;
        $firstEdit['seo']['title'] = 'Saved First By Admin One';

        $this->actingAs($adminOne)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_HOME),
                [
                    'concurrency_token' => $tokenOne,
                    'content' => $firstEdit,
                ],
            )
            ->assertRedirect(
                route('admin.pages.edit', ContentDocument::KEY_HOME),
            )
            ->assertSessionHasNoErrors();

        ['token' => $tokenAfterFirstSave] = loadDraftWithToken(
            ContentDocument::KEY_HOME,
        );
        expect($tokenAfterFirstSave)->not->toBe($tokenOne);

        $secondEdit = $initialContent;
        $secondEdit['seo']['title'] = 'Stale Overwrite Attempt By Admin Two';

        $conflictResponse = $this->actingAs($adminTwo)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_HOME),
                [
                    'concurrency_token' => $tokenOne,
                    'content' => $secondEdit,
                ],
            );

        $conflictResponse->assertRedirect(
            route('admin.pages.edit', ContentDocument::KEY_HOME),
        );
        $conflictResponse->assertSessionHasErrors('concurrency_token');

        ['draft' => $currentDraft] = loadDraftWithToken(
            ContentDocument::KEY_HOME,
        );
        expect($currentDraft->content['seo']['title'])
            ->toBe('Saved First By Admin One')
            ->and($currentDraft->updated_by)
            ->toBe($adminOne->id);
    },
);

test(
    'validator accepts all 14 valid section schemas and sanitizes rich text markup cleanly',
    function (): void {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create();
        $media = Media::query()->firstOrFail();

        [
            'token' => $aboutToken,
            'content' => $aboutContent,
        ] = loadDraftWithToken(ContentDocument::KEY_ABOUT);

        // Replace about optional sections + append all addable section types to verify full schema support across types.
        $aboutContent['sections'] = [
            $aboutContent['sections'][0], // essential about_hero preserved at index 0
            [
                'id' => Str::uuid()->toString(),
                'type' => 'studio_intro',
                'layout' => 'text_left_image_right',
                'is_visible' => true,
                'data' => [
                    'section_title' => 'Studio Intro',
                    'section_title_highlight' => 'Nusavera',
                    'section_description' => 'Intro summary',
                    'intro_heading' => 'WHO WE ARE',
                    'intro_highlight' => 'Trusted',
                    'body_html' => '<div onclick="alert(1)"><p>Clean paragraph <strong>bold</strong> and <a href="https://example.com" class="x" target="_blank">external</a> <a href="javascript:alert(1)">badlink</a></p><script>evil()</script></div>',
                    'image_media_id' => $media->id,
                    'image_alt' => 'Studio team image',
                ],
            ],
            [
                'id' => Str::uuid()->toString(),
                'type' => 'vision_mission',
                'layout' => 'stacked',
                'is_visible' => true,
                'data' => [
                    'title' => 'Vision',
                    'title_highlight' => 'Mission',
                    'description' => null,
                    'vision_title' => 'Our Vision',
                    'vision_icon' => 'sparkles',
                    'vision_text' => 'Deliver secure digital systems.',
                    'mission_title' => 'Our Mission',
                    'mission_icon' => 'target',
                    'mission_items' => [
                        [
                            'id' => Str::uuid()->toString(),
                            'is_active' => true,
                            'text_html' => '<p>Ship <strong>"Legacy"</strong> code <a href="https://evil.test">unwrapped</a></p><script>x()</script>',
                        ],
                    ],
                ],
            ],
            [
                'id' => Str::uuid()->toString(),
                'type' => 'company_values',
                'layout' => 'list_only',
                'is_visible' => true,
                'data' => [
                    'title' => 'Values',
                    'title_highlight' => null,
                    'description' => null,
                    'items' => [
                        [
                            'id' => Str::uuid()->toString(),
                            'is_active' => true,
                            'label' => 'Security',
                            'description' => 'Validate everything.',
                        ],
                    ],
                    'photos' => [],
                ],
            ],
            [
                'id' => Str::uuid()->toString(),
                'type' => 'clients',
                'layout' => 'logo_grid_3',
                'is_visible' => false, // hidden clients allows 0 items
                'data' => [
                    'title' => 'Clients',
                    'title_highlight' => null,
                    'description' => null,
                    'items' => [],
                ],
            ],
            [
                'id' => Str::uuid()->toString(),
                'type' => 'cta',
                'layout' => 'banner_centered',
                'is_visible' => true,
                'data' => [
                    'heading' => 'Ready to Collaborate?',
                    'description' => null,
                    'button_label' => 'Contact Us',
                    'button_url' => '/contact',
                ],
            ],
            [
                'id' => Str::uuid()->toString(),
                'type' => 'text_image',
                'layout' => 'text_only',
                'is_visible' => true,
                'data' => [
                    'heading' => 'Engineering Notes',
                    'heading_highlight' => null,
                    'body_html' => '<p>Text-only block without mandatory media.</p>',
                    'media_id' => null,
                    'media_alt' => null,
                    'cta' => [
                        'label' => 'Learn More',
                        'url' => 'mailto:hello@nusaverateknologi.com',
                    ],
                ],
            ],
        ];

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_ABOUT))
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_ABOUT),
                [
                    'concurrency_token' => $aboutToken,
                    'content' => $aboutContent,
                ],
            )
            ->assertRedirect(
                route('admin.pages.edit', ContentDocument::KEY_ABOUT),
            )
            ->assertSessionHasNoErrors();

        ['draft' => $savedAbout] = loadDraftWithToken(
            ContentDocument::KEY_ABOUT,
        );
        $studioBody = $savedAbout->content['sections'][1]['data']['body_html'];
        $missionInline =
            $savedAbout->content['sections'][2]['data']['mission_items'][0][
                'text_html'
            ];

        expect($studioBody)
            ->not->toContain('<script>')
            ->not->toContain('onclick=')
            ->not->toContain('javascript:')
            ->toContain('href="https://example.com"')
            ->toContain('target="_blank"')
            ->toContain('rel="noopener noreferrer"')
            ->and($missionInline)
            ->toBe('Ship <strong>"Legacy"</strong> code unwrapped');
    },
);

test(
    'validator rejects structural, layout, schema, enum, url, media-requirement, and script-only rich text violations',
    function (): void {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create();
        ['token' => $homeToken, 'content' => $homeContent] = loadDraftWithToken(
            ContentDocument::KEY_HOME,
        );

        expect($homeContent['sections'][3]['type'])->toBe('clients');

        // 1. Unknown top-level key & invalid schema_version
        $badEnvelope = $homeContent;
        $badEnvelope['schema_version'] = 2;
        $badEnvelope['injected_key'] = 'bad';

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_HOME),
                [
                    'concurrency_token' => $homeToken,
                    'content' => $badEnvelope,
                ],
            )
            ->assertSessionHasErrors([
                'content.schema_version',
                'content.injected_key',
            ]);

        // 2. Hidden essential section, disallowed section type, and duplicate section UUID
        $badStructure = $homeContent;
        $badStructure['sections'][0]['is_visible'] = false;
        $badStructure['sections'][] = [
            'id' => $homeContent['sections'][1]['id'], // duplicate UUID
            'type' => 'contact', // disallowed on home
            'layout' => 'flip_card_with_map',
            'is_visible' => true,
            'data' => [],
        ];

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_HOME),
                [
                    'concurrency_token' => $homeToken,
                    'content' => $badStructure,
                ],
            )
            ->assertSessionHasErrors([
                'content.sections.0.is_visible',
                'content.sections.8.id',
                'content.sections.8.type',
            ]);

        // 3. Invalid hero active slides count, layout, enum, unsafe URL, visible empty clients, missing text_image media, script-only body_html
        $badDetails = $homeContent;
        $badDetails['sections'][0]['layout'] = 'non_existent_layout';
        $badDetails['sections'][0]['data']['autoplay_ms'] = 99999;
        foreach (
            $badDetails['sections'][0]['data']['slides'] as $idx => $_slide
        ) {
            $badDetails['sections'][0]['data']['slides'][$idx][
                'is_active'
            ] = false;
        }
        $badDetails['sections'][0]['data']['slides'][0]['primary_cta']['url'] =
            "\x01javascript:alert(1)";
        $badDetails['sections'][1]['data']['items'][0]['icon'] =
            'forbidden_icon';
        // clients at index 3 visible with 0 items:
        $badDetails['sections'][3]['is_visible'] = true;
        $badDetails['sections'][3]['data']['items'] = [];
        // append text_image image_left with null media_id and script-only body_html
        $badDetails['sections'][] = [
            'id' => Str::uuid()->toString(),
            'type' => 'text_image',
            'layout' => 'image_left',
            'is_visible' => true,
            'data' => [
                'heading' => 'Block Title',
                'heading_highlight' => null,
                'body_html' => '<script>alert(1)</script>',
                'media_id' => null,
                'media_alt' => null,
                'cta' => null,
            ],
        ];

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_HOME),
                [
                    'concurrency_token' => $homeToken,
                    'content' => $badDetails,
                ],
            )
            ->assertSessionHasErrors([
                'content.sections.0.layout',
                'content.sections.0.data.autoplay_ms',
                'content.sections.0.data.slides',
                'content.sections.0.data.slides.0.primary_cta.url',
                'content.sections.1.data.items.0.icon',
                'content.sections.3.data.items',
                'content.sections.8.data.body_html',
                'content.sections.8.data.media_id',
            ]);

        // Ensure draft remained untouched after failed validations.
        ['draft' => $currentDraft] = loadDraftWithToken(
            ContentDocument::KEY_HOME,
        );
        expect($currentDraft->content)->toBe($homeContent);
    },
);

test(
    'validator protects essential section presence, uniqueness, index position, visibility, and UUID v4 rules',
    function (): void {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create();
        ['token' => $homeToken, 'content' => $homeContent] = loadDraftWithToken(
            ContentDocument::KEY_HOME,
        );

        // 1. Missing essential section
        $missingEssential = $homeContent;
        array_shift($missingEssential['sections']);

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_HOME),
                [
                    'concurrency_token' => $homeToken,
                    'content' => $missingEssential,
                ],
            )
            ->assertSessionHasErrors('content.sections');

        // 2. Duplicated essential section with distinct UUID v4 + slides with distinct UUIDs
        $duplicatedEssential = $homeContent;
        $clonedHero = $homeContent['sections'][0];
        $clonedHero['id'] = Str::uuid()->toString();
        foreach ($clonedHero['data']['slides'] as $idx => $_slide) {
            $clonedHero['data']['slides'][$idx]['id'] = Str::uuid()->toString();
        }
        $duplicatedEssential['sections'][] = $clonedHero;
        $dupIndex = count($duplicatedEssential['sections']) - 1;

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_HOME),
                [
                    'concurrency_token' => $homeToken,
                    'content' => $duplicatedEssential,
                ],
            )
            ->assertSessionHasErrors(["content.sections.{$dupIndex}.type"]);

        // 3. Moved essential section away from index 0
        $movedEssential = $homeContent;
        $hero = $movedEssential['sections'][0];
        $movedEssential['sections'][0] = $movedEssential['sections'][1];
        $movedEssential['sections'][1] = $hero;

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_HOME),
                [
                    'concurrency_token' => $homeToken,
                    'content' => $movedEssential,
                ],
            )
            ->assertSessionHasErrors(['content.sections.1.type']);

        // 4. Invalid UUID (v1 / non-v4) and cross-scope duplicate UUID between section & repeatable item
        $badUuids = $homeContent;
        $badUuids['sections'][1]['id'] = '550e8400-e29b-11d4-a716-446655440000'; // UUID v1
        $badUuids['sections'][1]['data']['items'][0]['id'] =
            $homeContent['sections'][0]['id']; // collides with hero_carousel section id

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_HOME),
                [
                    'concurrency_token' => $homeToken,
                    'content' => $badUuids,
                ],
            )
            ->assertSessionHasErrors([
                'content.sections.1.id',
                'content.sections.1.data.items.0.id',
            ]);
    },
);

test(
    'safe url validation rejects control characters consistently across validator and HTTP draft updates',
    function (): void {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create();
        ['token' => $homeToken, 'content' => $homeContent] = loadDraftWithToken(
            ContentDocument::KEY_HOME,
        );

        expect($homeContent['sections'][5]['type'])->toBe('portfolio_products');

        /** @var PageContentValidator $validator */
        $validator = app(PageContentValidator::class);

        foreach (
            [
                "\n/contact",
                "\thttps://example.com",
                "/contact\r",
                "\0/contact",
                "\n",
            ] as $unsafeUrl
        ) {
            // Direct validator rejection on both required and nullable URL fields
            $invalidContent = $homeContent;
            $invalidContent['sections'][0]['data']['slides'][0]['primary_cta'][
                'url'
            ] = $unsafeUrl; // required CTA url
            $invalidContent['sections'][0]['data']['explore_url'] = $unsafeUrl; // nullable *_url
            $invalidContent['sections'][5]['data']['items'][0][
                'url'
            ] = $unsafeUrl; // nullable .url

            try {
                $validator->validateAndSanitize(
                    ContentDocument::KEY_HOME,
                    $invalidContent,
                );
                $this->fail(
                    'Expected ValidationException for unsafe URL control character.',
                );
            } catch (ValidationException $e) {
                expect($e->errors())->toHaveKeys([
                    'content.sections.0.data.slides.0.primary_cta.url',
                    'content.sections.0.data.explore_url',
                    'content.sections.5.data.items.0.url',
                ]);
            }

            // Full HTTP pipeline (including TrimStrings & ConvertEmptyStringsToNull) must also reject it
            $this->actingAs($admin)
                ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
                ->put(
                    route(
                        'admin.pages.draft.update',
                        ContentDocument::KEY_HOME,
                    ),
                    [
                        'concurrency_token' => $homeToken,
                        'content' => $invalidContent,
                    ],
                )
                ->assertRedirect(
                    route('admin.pages.edit', ContentDocument::KEY_HOME),
                )
                ->assertSessionHasErrors([
                    'content.sections.0.data.slides.0.primary_cta.url',
                    'content.sections.0.data.explore_url',
                    'content.sections.5.data.items.0.url',
                ]);
        }

        // Normal leading/trailing spaces on valid URLs still normalize cleanly
        $spacedValid = $homeContent;
        $spacedValid['sections'][0]['data']['slides'][0]['primary_cta']['url'] =
            '  /contact  ';
        $spacedValid['sections'][5]['data']['items'][0]['url'] = '   ';

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_HOME),
                [
                    'concurrency_token' => $homeToken,
                    'content' => $spacedValid,
                ],
            )
            ->assertSessionHasNoErrors();

        ['draft' => $savedDraft] = loadDraftWithToken(
            ContentDocument::KEY_HOME,
        );
        expect(
            $savedDraft->content['sections'][0]['data']['slides'][0][
                'primary_cta'
            ]['url'],
        )
            ->toBe('/contact')
            ->and(
                $savedDraft->content['sections'][5]['data']['items'][0]['url'],
            )
            ->toBeNull();
    },
);

test(
    'non-existent media reference is rejected at exact field path without mutating draft or pivots',
    function (): void {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create();
        [
            'draft' => $draftBefore,
            'token' => $token,
            'content' => $homeContent,
        ] = loadDraftWithToken(ContentDocument::KEY_HOME);
        $pivotsBefore = $draftBefore
            ->media()
            ->pluck('media.id')
            ->sort()
            ->values()
            ->all();

        expect($homeContent['sections'][5]['type'])->toBe('portfolio_products');

        $missingMediaId = (int) Media::query()->max('id') + 9999;
        $badContent = $homeContent;
        $badContent['sections'][5]['data']['items'][0][
            'thumbnail_media_id'
        ] = $missingMediaId;
        $badContent['sections'][5]['data']['items'][0]['thumbnail_alt'] =
            'Missing asset alt';

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_HOME),
                [
                    'concurrency_token' => $token,
                    'content' => $badContent,
                ],
            )
            ->assertRedirect(
                route('admin.pages.edit', ContentDocument::KEY_HOME),
            )
            ->assertSessionHasErrors(
                'content.sections.5.data.items.0.thumbnail_media_id',
            );

        $draftAfter = $draftBefore->fresh();
        expect($draftAfter?->content)
            ->toBe($homeContent)
            ->and(
                $draftAfter
                    ?->media()
                    ->pluck('media.id')
                    ->sort()
                    ->values()
                    ->all(),
            )
            ->toBe($pivotsBefore);
    },
);

test(
    'broken media availability (missing file, disallowed mime, disallowed disk, unsafe path) is rejected and broken refs can be replaced or cleared',
    function (): void {
        Storage::fake(Media::DISK_LOCAL);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create();

        /** @var MediaService $mediaService */
        $mediaService = app(MediaService::class);
        $validReplacement = $mediaService->store(
            UploadedFile::fake()->image('replacement-thumb.png', 160, 120),
            'Valid replacement thumbnail',
        );

        // 1. Missing physical file on disk
        $missingFileMedia = Media::query()->create([
            'disk' => Media::DISK_LOCAL,
            'path' => 'media/uploads/2026/12/missing-on-disk.png',
            'original_name' => 'missing-on-disk.png',
            'mime_type' => 'image/png',
            'size' => 1234,
            'alt_text' => 'Missing physical file',
        ]);

        // 2. Disallowed mime_type (even with file present on disk)
        Storage::disk(Media::DISK_LOCAL)->put(
            'media/uploads/2026/12/bad-mime.pdf',
            '%PDF-1.4',
        );
        $badMimeMedia = Media::query()->create([
            'disk' => Media::DISK_LOCAL,
            'path' => 'media/uploads/2026/12/bad-mime.pdf',
            'original_name' => 'bad-mime.pdf',
            'mime_type' => 'application/pdf',
            'size' => 128,
            'alt_text' => 'Invalid mime asset',
        ]);

        // 3. Disallowed disk
        $badDiskMedia = Media::query()->create([
            'disk' => 'public',
            'path' => 'media/uploads/2026/12/public-disk.png',
            'original_name' => 'public-disk.png',
            'mime_type' => 'image/png',
            'size' => 256,
            'alt_text' => 'Disallowed disk asset',
        ]);

        // 4. Unsafe relative path
        $unsafePathMedia = Media::query()->create([
            'disk' => Media::DISK_LOCAL,
            'path' => '../secret/escape.png',
            'original_name' => 'escape.png',
            'mime_type' => 'image/png',
            'size' => 256,
            'alt_text' => 'Unsafe path asset',
        ]);

        [
            'draft' => $draftBefore,
            'token' => $tokenOne,
            'content' => $homeContent,
        ] = loadDraftWithToken(ContentDocument::KEY_HOME);
        $pivotsBefore = $draftBefore
            ->media()
            ->pluck('media.id')
            ->sort()
            ->values()
            ->all();

        expect($homeContent['sections'][5]['type'])->toBe('portfolio_products');

        foreach (
            [$missingFileMedia, $badMimeMedia, $badDiskMedia, $unsafePathMedia] as $brokenMedia
        ) {
            $attempt = $homeContent;
            $attempt['sections'][5]['data']['items'][0]['thumbnail_media_id'] =
                $brokenMedia->id;
            $attempt['sections'][5]['data']['items'][0]['thumbnail_alt'] =
                'Broken media attempt';

            $this->actingAs($admin)
                ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
                ->put(
                    route(
                        'admin.pages.draft.update',
                        ContentDocument::KEY_HOME,
                    ),
                    [
                        'concurrency_token' => $tokenOne,
                        'content' => $attempt,
                    ],
                )
                ->assertRedirect(
                    route('admin.pages.edit', ContentDocument::KEY_HOME),
                )
                ->assertSessionHasErrors(
                    'content.sections.5.data.items.0.thumbnail_media_id',
                );
        }

        expect($draftBefore->fresh()?->content)
            ->toBe($homeContent)
            ->and(
                $draftBefore
                    ->fresh()
                    ?->media()
                    ->pluck('media.id')
                    ->sort()
                    ->values()
                    ->all(),
            )
            ->toBe($pivotsBefore);

        // Simulate broken media references ALREADY stored in an existing draft: editor still loads, and admin can replace or clear them.
        $corruptedDraftContent = $homeContent;
        $corruptedDraftContent['sections'][0]['data']['slides'][0]['background_media_id'] = $missingFileMedia->id;
        $corruptedDraftContent['sections'][0]['data']['slides'][0]['background_alt'] = 'Corrupted hero background';
        $corruptedDraftContent['sections'][5]['data']['items'][0][
            'thumbnail_media_id'
        ] = $missingFileMedia->id;
        $corruptedDraftContent['sections'][5]['data']['items'][0][
            'thumbnail_alt'
        ] = 'Corrupted legacy thumbnail';
        $draftBefore->content = $corruptedDraftContent;
        $draftBefore->save();

        ['token' => $corruptedToken] = loadDraftWithToken(
            ContentDocument::KEY_HOME,
        );

        $this->actingAs($admin)
            ->get(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->assertOk();

        // Clearing broken nullable portfolio thumbnail while replacing broken required hero background media succeeds cleanly.
        $repaired = $corruptedDraftContent;
        $repaired['sections'][0]['data']['slides'][0]['background_media_id'] =
            $validReplacement->id;
        $repaired['sections'][0]['data']['slides'][0]['background_alt'] =
            'Replaced valid background';
        $repaired['sections'][5]['data']['items'][0][
            'thumbnail_media_id'
        ] = null;
        $repaired['sections'][5]['data']['items'][0]['thumbnail_alt'] = null;

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_HOME),
                [
                    'concurrency_token' => $corruptedToken,
                    'content' => $repaired,
                ],
            )
            ->assertRedirect(
                route('admin.pages.edit', ContentDocument::KEY_HOME),
            )
            ->assertSessionHasNoErrors();

        ['draft' => $draftAfterRepair] = loadDraftWithToken(
            ContentDocument::KEY_HOME,
        );
        expect(
            $draftAfterRepair->content['sections'][0]['data']['slides'][0][
                'background_media_id'
            ],
        )
            ->toBe($validReplacement->id)
            ->and(
                $draftAfterRepair->content['sections'][5]['data']['items'][0][
                    'thumbnail_media_id'
                ],
            )
            ->toBeNull();
    },
);

test(
    'draft save deduplicates shared media pivots, retains hidden and inactive refs, and manages delete protection',
    function (): void {
        Storage::fake(Media::DISK_LOCAL);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create();

        /** @var MediaService $mediaService */
        $mediaService = app(MediaService::class);
        $hiddenSectionMedia = $mediaService->store(
            UploadedFile::fake()->image('draft-only-banner.png', 160, 120),
            'Draft only hidden section banner',
        );
        $inactiveItemMedia = $mediaService->store(
            UploadedFile::fake()->image(
                'inactive-portfolio-thumb.png',
                160,
                120,
            ),
            'Draft only inactive portfolio thumbnail',
        );

        expect($hiddenSectionMedia->fresh()->snapshots()->count())
            ->toBe(0)
            ->and($inactiveItemMedia->fresh()->snapshots()->count())
            ->toBe(0);

        ['token' => $tokenOne, 'content' => $aboutContent] = loadDraftWithToken(
            ContentDocument::KEY_ABOUT,
        );
        $publishedAbout = ContentSnapshot::query()
            ->where(
                'document_id',
                ContentDocument::query()
                    ->where('key', ContentDocument::KEY_ABOUT)
                    ->value('id'),
            )
            ->where('state', ContentSnapshot::STATE_PUBLISHED)
            ->firstOrFail();
        $publishedMediaBefore = $publishedAbout
            ->media()
            ->pluck('media.id')
            ->sort()
            ->values()
            ->all();

        // Attach $hiddenSectionMedia across TWO fields (hidden text_image AND studio_intro) to test pivot deduplication,
        // plus $inactiveItemMedia inside a repeatable item with is_active = false.
        $aboutContent['sections'][1]['data']['image_media_id'] =
            $hiddenSectionMedia->id; // studio_intro
        $aboutContent['sections'][] = [
            'id' => Str::uuid()->toString(),
            'type' => 'text_image',
            'layout' => 'image_left',
            'is_visible' => false,
            'data' => [
                'heading' => 'Hidden Section With Media',
                'heading_highlight' => null,
                'body_html' => '<p>Hidden section body text.</p>',
                'media_id' => $hiddenSectionMedia->id, // duplicate reference across two sections
                'media_alt' => 'Hidden section banner',
                'cta' => null,
            ],
        ];
        $aboutContent['sections'][] = [
            'id' => Str::uuid()->toString(),
            'type' => 'portfolio_products',
            'layout' => 'two_col_cards',
            'is_visible' => true,
            'data' => [
                'title' => 'Showcase',
                'title_highlight' => null,
                'description' => null,
                'subheading' => null,
                'items' => [
                    [
                        'id' => Str::uuid()->toString(),
                        'is_active' => true,
                        'category' => 'Active',
                        'title' => 'Active Item',
                        'description' => 'Active item description.',
                        'thumbnail_media_id' => null,
                        'thumbnail_alt' => null,
                        'url' => null,
                    ],
                    [
                        'id' => Str::uuid()->toString(),
                        'is_active' => false,
                        'category' => 'Archived',
                        'title' => 'Inactive Item',
                        'description' => 'Inactive item holding draft-only media.',
                        'thumbnail_media_id' => $inactiveItemMedia->id,
                        'thumbnail_alt' => 'Inactive item thumbnail',
                        'url' => null,
                    ],
                ],
            ],
        ];

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_ABOUT))
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_ABOUT),
                [
                    'concurrency_token' => $tokenOne,
                    'content' => $aboutContent,
                ],
            )
            ->assertSessionHasNoErrors();

        [
            'draft' => $draftAfterAttach,
            'token' => $tokenTwo,
        ] = loadDraftWithToken(ContentDocument::KEY_ABOUT);

        $hiddenPivotCount = DB::table('content_snapshot_media')
            ->where('snapshot_id', $draftAfterAttach->id)
            ->where('media_id', $hiddenSectionMedia->id)
            ->count();

        expect($hiddenPivotCount)
            ->toBe(1)
            ->and($draftAfterAttach->media()->pluck('media.id')->all())
            ->toContain($hiddenSectionMedia->id)
            ->toContain($inactiveItemMedia->id)
            ->and(
                $publishedAbout
                    ->fresh()
                    ?->media()
                    ->pluck('media.id')
                    ->sort()
                    ->values()
                    ->all(),
            )
            ->toBe($publishedMediaBefore)
            ->and(
                Storage::disk(Media::DISK_LOCAL)->exists(
                    $hiddenSectionMedia->path,
                ),
            )
            ->toBeTrue()
            ->and(
                Storage::disk(Media::DISK_LOCAL)->exists(
                    $inactiveItemMedia->path,
                ),
            )
            ->toBeTrue();

        expect(fn () => $mediaService->delete($hiddenSectionMedia))->toThrow(
            MediaInUseException::class,
        );
        expect(fn () => $mediaService->delete($inactiveItemMedia))->toThrow(
            MediaInUseException::class,
        );

        // Remove the hidden text_image section (leaving studio_intro still referencing $hiddenSectionMedia) + remove portfolio section ($inactiveItemMedia).
        array_pop($aboutContent['sections']); // remove portfolio_products ($inactiveItemMedia)
        array_pop($aboutContent['sections']); // remove hidden text_image (1 of 2 refs to $hiddenSectionMedia)

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_ABOUT))
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_ABOUT),
                [
                    'concurrency_token' => $tokenTwo,
                    'content' => $aboutContent,
                ],
            )
            ->assertSessionHasNoErrors();

        [
            'draft' => $draftAfterPartialRemove,
            'token' => $tokenThree,
        ] = loadDraftWithToken(ContentDocument::KEY_ABOUT);
        $draftPivotsPartial = $draftAfterPartialRemove
            ->media()
            ->pluck('media.id')
            ->all();

        expect($draftPivotsPartial)
            ->toContain($hiddenSectionMedia->id)
            ->not->toContain($inactiveItemMedia->id);

        // Partial detach must still block deleting $hiddenSectionMedia, while $inactiveItemMedia is now deletable.
        expect(fn () => $mediaService->delete($hiddenSectionMedia))->toThrow(
            MediaInUseException::class,
        );
        $mediaService->delete($inactiveItemMedia);
        expect(
            Media::query()->whereKey($inactiveItemMedia->id)->exists(),
        )->toBeFalse();

        // Remove the final remaining reference to $hiddenSectionMedia from studio_intro.
        $fallbackMedia = Media::query()
            ->whereKeyNot($hiddenSectionMedia->id)
            ->firstOrFail();
        $aboutContent['sections'][1]['data']['image_media_id'] =
            $fallbackMedia->id;

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_ABOUT))
            ->put(
                route('admin.pages.draft.update', ContentDocument::KEY_ABOUT),
                [
                    'concurrency_token' => $tokenThree,
                    'content' => $aboutContent,
                ],
            )
            ->assertSessionHasNoErrors();

        expect(
            $draftAfterPartialRemove
                ->fresh()
                ?->media()
                ->pluck('media.id')
                ->all(),
        )->not->toContain($hiddenSectionMedia->id);

        // Physical file was NOT deleted during draft save, and MediaService::delete() is now unblocked cleanly.
        expect(
            Storage::disk(Media::DISK_LOCAL)->exists($hiddenSectionMedia->path),
        )->toBeTrue();
        $mediaService->delete($hiddenSectionMedia);
        expect(
            Media::query()->whereKey($hiddenSectionMedia->id)->exists(),
        )->toBeFalse();
    },
);

test(
    'database transaction rolls back draft content, timestamps, concurrency token, and detached/inserted pivots when sync fails',
    function (): void {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create(['name' => 'Rollback Tester']);
        [
            'draft' => $draftBefore,
            'token' => $tokenBefore,
            'content' => $aboutContent,
        ] = loadDraftWithToken(ContentDocument::KEY_ABOUT);

        $publishedBefore = ContentSnapshot::query()
            ->where('document_id', $draftBefore->document_id)
            ->where('state', ContentSnapshot::STATE_PUBLISHED)
            ->firstOrFail();

        $draftUpdatedAtBefore = $draftBefore->updated_at?->format(
            'Y-m-d H:i:s.u',
        );
        $draftPivotsBefore = $draftBefore
            ->media()
            ->pluck('media.id')
            ->sort()
            ->values()
            ->all();
        $publishedContentBefore = $publishedBefore->content;
        $publishedAtBefore = $publishedBefore->published_at?->format(
            'Y-m-d H:i:s.u',
        );
        $publishedPivotsBefore = $publishedBefore
            ->media()
            ->pluck('media.id')
            ->sort()
            ->values()
            ->all();

        $newMedia = Media::query()
            ->whereNotIn('id', $draftPivotsBefore)
            ->firstOrFail();

        // Advance clock so draft->updated_at would change if the DB write were committed.
        $this->travel(5)->seconds();

        // Mutate BOTH title AND replace studio_intro.image_media_id so sync() executes DELETE on old pivot AND INSERT on $newMedia.
        $modified = $aboutContent;
        $modified['seo']['title'] = 'SHOULD_ROLLBACK_TITLE';
        $modified['page_subtitle'] = 'SHOULD_ROLLBACK_SUBTITLE';
        $modified['sections'][1]['data']['image_media_id'] = $newMedia->id;

        DB::statement(
            "CREATE TRIGGER fail_pivot_sync BEFORE INSERT ON content_snapshot_media BEGIN SELECT RAISE(ABORT, 'Simulated pivot sync failure'); END;",
        );

        try {
            /** @var PageContentSnapshotService $service */
            $service = app(PageContentSnapshotService::class);

            expect(
                fn () => $service->saveDraft(
                    ContentDocument::KEY_ABOUT,
                    $modified,
                    $tokenBefore,
                    $admin,
                ),
            )->toThrow(QueryException::class);
        } finally {
            DB::statement('DROP TRIGGER IF EXISTS fail_pivot_sync;');
        }

        /** @var PageContentSnapshotService $service */
        $service = app(PageContentSnapshotService::class);
        $draftAfter = $draftBefore->fresh();
        $publishedAfter = $publishedBefore->fresh();

        expect($draftAfter)
            ->not->toBeNull()
            ->and($draftAfter?->content)
            ->toBe($aboutContent)
            ->and($draftAfter?->updated_by)
            ->toBe($draftBefore->updated_by)
            ->and($draftAfter?->updated_at?->format('Y-m-d H:i:s.u'))
            ->toBe($draftUpdatedAtBefore)
            ->and($service->computeConcurrencyToken($draftAfter))
            ->toBe($tokenBefore)
            ->and(
                $draftAfter
                    ?->media()
                    ->pluck('media.id')
                    ->sort()
                    ->values()
                    ->all(),
            )
            ->toBe($draftPivotsBefore)
            ->and($publishedAfter?->content)
            ->toBe($publishedContentBefore)
            ->and($publishedAfter?->published_at?->format('Y-m-d H:i:s.u'))
            ->toBe($publishedAtBefore)
            ->and(
                $publishedAfter
                    ?->media()
                    ->pluck('media.id')
                    ->sort()
                    ->values()
                    ->all(),
            )
            ->toBe($publishedPivotsBefore);
    },
);
