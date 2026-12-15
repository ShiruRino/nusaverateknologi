<?php

use App\Exceptions\MediaInUseException;
use App\Models\ContentDocument;
use App\Models\ContentSnapshot;
use App\Models\Media;
use App\Models\User;
use App\Services\MediaService;
use App\Services\PageContentSnapshotService;
use Database\Seeders\CmsContentSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Load current draft/published snapshots and concurrency tokens for a fixed CMS page.
 *
 * @return array{
 *     document: ContentDocument,
 *     draft: ContentSnapshot,
 *     published: ContentSnapshot|null,
 *     concurrency_token: string,
 *     lifecycle_token: string
 * }
 */
function loadPageLifecycleTokens(string $pageKey): array
{
    $document = ContentDocument::query()
        ->where('key', $pageKey)
        ->where('type', ContentDocument::TYPE_PAGE)
        ->firstOrFail();

    $draft = ContentSnapshot::query()
        ->where('document_id', $document->id)
        ->where('state', ContentSnapshot::STATE_DRAFT)
        ->firstOrFail();

    $published = ContentSnapshot::query()
        ->where('document_id', $document->id)
        ->where('state', ContentSnapshot::STATE_PUBLISHED)
        ->first();

    /** @var PageContentSnapshotService $service */
    $service = app(PageContentSnapshotService::class);

    return [
        'document' => $document,
        'draft' => $draft,
        'published' => $published,
        'concurrency_token' => $service->computeConcurrencyToken($draft),
        'lifecycle_token' => $service->computeLifecycleToken($draft, $published),
    ];
}

test(
    'guests and unverified users cannot access private preview, publish, or discard endpoints',
    function (): void {
        foreach (ContentDocument::PAGE_KEYS as $key) {
            $this->get(route('admin.pages.preview', $key))->assertRedirect(
                route('login'),
            );
            $this->post(route('admin.pages.publish', $key), [])->assertRedirect(
                route('login'),
            );
            $this->post(route('admin.pages.discard', $key), [])->assertRedirect(
                route('login'),
            );
        }

        $unverified = User::factory()->unverified()->create();

        foreach (ContentDocument::PAGE_KEYS as $key) {
            $this->actingAs($unverified)
                ->get(route('admin.pages.preview', $key))
                ->assertRedirect(route('verification.notice'));

            $this->actingAs($unverified)
                ->post(route('admin.pages.publish', $key), [])
                ->assertRedirect(route('verification.notice'));

            $this->actingAs($unverified)
                ->post(route('admin.pages.discard', $key), [])
                ->assertRedirect(route('verification.notice'));
        }
    },
);

test(
    'private preview handles invalid keys, missing documents, missing drafts, missing published settings, and invalid draft JSON safely without writes or fixture fallback',
    function (): void {
        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->get('/admin/pages/site_settings/preview')
            ->assertNotFound();
        $this->actingAs($admin)
            ->get('/admin/pages/unknown-page/preview')
            ->assertNotFound();

        // Missing page document -> 404 with zero auto-creation
        $this->actingAs($admin)
            ->get(route('admin.pages.preview', ContentDocument::KEY_HOME))
            ->assertNotFound();

        expect(ContentDocument::query()->count())
            ->toBe(0)
            ->and(ContentSnapshot::query()->count())
            ->toBe(0);

        // Page document with published snapshot only (missing draft) -> 404, never substitutes published content
        $homeDoc = ContentDocument::query()->create([
            'key' => ContentDocument::KEY_HOME,
            'type' => ContentDocument::TYPE_PAGE,
        ]);
        ContentSnapshot::query()->create([
            'document_id' => $homeDoc->id,
            'state' => ContentSnapshot::STATE_PUBLISHED,
            'content' => [
                'schema_version' => 1,
                'seo' => ['title' => 'Published Only', 'description' => 'Desc'],
                'page_subtitle' => 'Published',
                'sections' => [],
            ],
            'published_at' => now(),
        ]);

        $this->actingAs($admin)
            ->get(route('admin.pages.preview', ContentDocument::KEY_HOME))
            ->assertNotFound();

        expect(ContentSnapshot::query()->count())->toBe(1);

        // Seed full CMS, then test missing published site_settings and corrupted draft JSON
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        ContentSnapshot::query()->delete();
        ContentDocument::query()->delete();
        $this->seed(CmsContentSeeder::class);

        $settingsDoc = ContentDocument::query()
            ->where('key', ContentDocument::KEY_SITE_SETTINGS)
            ->firstOrFail();
        $publishedSettings = $settingsDoc->publishedSnapshot;
        expect($publishedSettings)->not->toBeNull();
        $publishedSettings->delete();

        // Must return 404 when published site_settings is missing (must NOT fall back to draft settings or fixtures)
        $this->actingAs($admin)
            ->get(route('admin.pages.preview', ContentDocument::KEY_HOME))
            ->assertNotFound();

        // Re-seed published settings, then corrupt home draft JSON -> 422 (must NOT fall back to fixtures)
        $this->seed(CmsContentSeeder::class);
        $homeDraft = ContentDocument::query()
            ->where('key', ContentDocument::KEY_HOME)
            ->firstOrFail()->draftSnapshot;
        $homeDraft->content = ['schema_version' => 999, 'sections' => []];
        $homeDraft->save();

        $this->actingAs($admin)
            ->get(route('admin.pages.preview', ContentDocument::KEY_HOME))
            ->assertStatus(422);
    },
);

test(
    'verified admin private preview renders saved draft with published global settings, draft-only media, no-store/noindex headers, and zero DB writes',
    function (): void {
        Storage::fake(Media::DISK_LOCAL);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create(['name' => 'Preview Admin']);

        /** @var MediaService $mediaService */
        $mediaService = app(MediaService::class);
        $draftOnlyImage = $mediaService->store(
            UploadedFile::fake()->image('preview-draft-hero.png', 200, 120),
            'Preview Draft Hero Image',
        );

        // Mutate site_settings DRAFT so we can prove preview uses PUBLISHED site_settings only
        $settingsDoc = ContentDocument::query()
            ->where('key', ContentDocument::KEY_SITE_SETTINGS)
            ->firstOrFail();
        $settingsDraft = $settingsDoc->draftSnapshot;
        $settingsDraftContent = $settingsDraft->content;
        $settingsDraftContent['branding']['site_name'] =
            'DRAFT_SETTINGS_MUST_NOT_APPEAR';
        $settingsDraft->content = $settingsDraftContent;
        $settingsDraft->save();

        // Update Home draft with unique marker, draft-only media, a hidden section, and an inactive slide
        $state = loadPageLifecycleTokens(ContentDocument::KEY_HOME);
        $updatedHome = $state['draft']->content;
        $updatedHome['seo']['title'] = 'PRIVATE_PREVIEW_HOME_DRAFT_TITLE';
        $updatedHome['page_subtitle'] = 'Preview Sub';
        $updatedHome['sections'][0]['data']['slides'][0][
            'background_media_id'
        ] = $draftOnlyImage->id;
        $updatedHome['sections'][0]['data']['slides'][0]['background_alt'] =
            'Draft Only Preview Hero';
        $updatedHome['sections'][0]['data']['slides'][] = [
            'id' => Str::uuid()->toString(),
            'is_active' => false,
            'eyebrow' => 'INACTIVE_SLIDE_SHOULD_HIDE',
            'title' => 'Inactive Slide',
            'title_highlight' => null,
            'subtitle' => 'Must not render in preview.',
            'background_media_id' => $draftOnlyImage->id,
            'background_alt' => 'Inactive slide bg',
            'primary_cta' => null,
            'secondary_cta' => null,
        ];
        $updatedHome['sections'][] = [
            'id' => Str::uuid()->toString(),
            'type' => 'text_image',
            'layout' => 'text_only',
            'is_visible' => false,
            'data' => [
                'heading' => 'HIDDEN_SECTION_MUST_NOT_APPEAR',
                'heading_highlight' => null,
                'body_html' => '<p>Hidden draft section body.</p>',
                'media_id' => null,
                'media_alt' => null,
                'cta' => null,
            ],
        ];

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->put(route('admin.pages.draft.update', ContentDocument::KEY_HOME), [
                'concurrency_token' => $state['concurrency_token'],
                'content' => $updatedHome,
            ])
            ->assertSessionHasNoErrors();

        $snapshotCountBefore = ContentSnapshot::query()->count();
        $documentCountBefore = ContentDocument::query()->count();

        $response = $this->actingAs($admin)->get(
            route('admin.pages.preview', ContentDocument::KEY_HOME),
        );

        $response->assertOk();
        $cacheControl = strtolower(
            (string) $response->headers->get('Cache-Control'),
        );
        expect($cacheControl)
            ->toContain('private')
            ->toContain('no-store');
        $response->assertHeader('X-Robots-Tag', 'noindex, nofollow');
        $response->assertSee(
            '<meta name="robots" content="noindex, nofollow">',
            false,
        );

        $response->assertInertia(
            fn (Assert $page) => $page
                ->component('public/home')
                ->where('isPreview', true)
                ->where('previewMeta.pageKey', ContentDocument::KEY_HOME)
                ->where(
                    'previewMeta.editUrl',
                    route('admin.pages.edit', ContentDocument::KEY_HOME, false),
                )
                ->where('page.seo.title', 'PRIVATE_PREVIEW_HOME_DRAFT_TITLE')
                ->where('page.page_subtitle', 'Preview Sub')
                ->where(
                    'page.sections.0.data.slides.0.background_url',
                    route('media.show', $draftOnlyImage, false),
                )
                ->missing('page.sections.0.data.slides.0.disk')
                ->missing('page.sections.0.data.slides.0.path')
                ->where('siteSettings.branding.site_name', 'Nusavera Teknologi')
                ->where(
                    'siteSettings.branding.logo_url',
                    fn (string $url) => str_starts_with($url, '/media/'),
                )
                ->missing('siteSettings.branding.disk')
                ->missing('siteSettings.branding.path'),
        );

        // Hidden sections and inactive slides must be excluded from preview output
        $response
            ->assertDontSee('HIDDEN_SECTION_MUST_NOT_APPEAR')
            ->assertDontSee('INACTIVE_SLIDE_SHOULD_HIDE')
            ->assertDontSee('DRAFT_SETTINGS_MUST_NOT_APPEAR');

        // Preview also works for About and Contact without DB writes
        $this->actingAs($admin)
            ->get(route('admin.pages.preview', ContentDocument::KEY_ABOUT))
            ->assertOk()
            ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
            ->assertInertia(
                fn (Assert $page) => $page
                    ->component('public/about')
                    ->where('isPreview', true)
                    ->where('previewMeta.pageKey', ContentDocument::KEY_ABOUT),
            );

        $this->actingAs($admin)
            ->get(route('admin.pages.preview', ContentDocument::KEY_CONTACT))
            ->assertOk()
            ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
            ->assertInertia(
                fn (Assert $page) => $page
                    ->component('public/contact')
                    ->where('isPreview', true)
                    ->where(
                        'previewMeta.pageKey',
                        ContentDocument::KEY_CONTACT,
                    ),
            );

        expect(ContentSnapshot::query()->count())
            ->toBe($snapshotCountBefore)
            ->and(ContentDocument::query()->count())
            ->toBe($documentCountBefore);

        // Draft-only media is readable by verified admin, blocked for guest, and public home never leaks draft title
        $this->actingAs($admin)
            ->get(route('media.show', $draftOnlyImage))
            ->assertOk();
        auth()->logout();
        $this->get(route('media.show', $draftOnlyImage))->assertNotFound();
        $this->get(route('home'))
            ->assertOk()
            ->assertDontSee('PRIVATE_PREVIEW_HOME_DRAFT_TITLE');
    },
);

test(
    'publish persists validated draft across home, about, and contact, ignores forged client fields, syncs media pivots, and unlocks public media serving',
    function (): void {
        Storage::fake(Media::DISK_LOCAL);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create(['name' => 'Publisher Admin']);

        /** @var MediaService $mediaService */
        $mediaService = app(MediaService::class);
        $newPublishedMedia = $mediaService->store(
            UploadedFile::fake()->image('published-banner.png', 180, 120),
            'Newly Published Banner',
        );
        $inactiveItemMedia = $mediaService->store(
            UploadedFile::fake()->image('published-inactive-item.png', 180, 120),
            'Inactive Item Media',
        );

        // Before publish, guest cannot view draft-only media
        $this->get(route('media.show', $newPublishedMedia))->assertNotFound();

        foreach (ContentDocument::PAGE_KEYS as $key) {
            $state = loadPageLifecycleTokens($key);
            $updatedContent = $state['draft']->content;
            $updatedContent['seo']['title'] = "PUBLISHED_DB_TITLE_{$key}";

            if ($key === ContentDocument::KEY_ABOUT) {
                // Attach $newPublishedMedia in TWO places (studio_intro + hidden text_image) for deduplication
                // and $inactiveItemMedia inside an inactive repeatable item.
                $updatedContent['sections'][1]['data']['image_media_id'] =
                    $newPublishedMedia->id;
                $updatedContent['sections'][] = [
                    'id' => Str::uuid()->toString(),
                    'type' => 'text_image',
                    'layout' => 'image_left',
                    'is_visible' => false,
                    'data' => [
                        'heading' => 'Hidden Section Published Pivot',
                        'heading_highlight' => null,
                        'body_html' => '<p>Hidden section body.</p>',
                        'media_id' => $newPublishedMedia->id,
                        'media_alt' => 'Hidden section shared media',
                        'cta' => null,
                    ],
                ];
                $updatedContent['sections'][] = [
                    'id' => Str::uuid()->toString(),
                    'type' => 'portfolio_products',
                    'layout' => 'two_col_cards',
                    'is_visible' => true,
                    'data' => [
                        'title' => 'Archive',
                        'title_highlight' => null,
                        'description' => null,
                        'subheading' => null,
                        'items' => [
                            [
                                'id' => Str::uuid()->toString(),
                                'is_active' => false,
                                'category' => 'Hidden',
                                'title' => 'Inactive Item',
                                'description' => 'Inactive item media pivot.',
                                'thumbnail_media_id' => $inactiveItemMedia->id,
                                'thumbnail_alt' => 'Inactive thumb',
                                'url' => null,
                            ],
                        ],
                    ],
                ];
            }

            $this->actingAs($admin)
                ->from(route('admin.pages.edit', $key))
                ->put(route('admin.pages.draft.update', $key), [
                    'concurrency_token' => $state['concurrency_token'],
                    'content' => $updatedContent,
                ])
                ->assertSessionHasNoErrors();

            $afterSave = loadPageLifecycleTokens($key);
            $draftUpdatedAtBeforePublish = $afterSave['draft']->updated_at?->format(
                'Y-m-d H:i:s.u',
            );

            $this->travel(3)->seconds();

            // Send forged client fields alongside publish request; server must ignore them and publish persisted draft only
            $this->actingAs($admin)
                ->from(route('admin.pages.edit', $key))
                ->post(route('admin.pages.publish', $key), [
                    'concurrency_token' => $afterSave['concurrency_token'],
                    'lifecycle_token' => $afterSave['lifecycle_token'],
                    'content' => [
                        'seo' => ['title' => 'FORGED_CLIENT_CONTENT'],
                    ],
                    'state' => ContentSnapshot::STATE_DRAFT,
                    'document_id' => 999999,
                    'updated_by' => 999999,
                    'published_at' => '2000-01-01 00:00:00',
                ])
                ->assertRedirect(route('admin.pages.edit', $key))
                ->assertSessionHasNoErrors();

            $afterPublish = loadPageLifecycleTokens($key);

            expect($afterPublish['published'])
                ->not->toBeNull()
                ->and($afterPublish['published']?->state)
                ->toBe(ContentSnapshot::STATE_PUBLISHED)
                ->and($afterPublish['published']?->content['seo']['title'])
                ->toBe("PUBLISHED_DB_TITLE_{$key}")
                ->and($afterPublish['published']?->updated_by)
                ->toBe($admin->id)
                ->and($afterPublish['published']?->published_at)
                ->not->toBeNull()
                ->and(
                    $afterPublish['draft']->updated_at?->format(
                        'Y-m-d H:i:s.u',
                    ),
                )
                ->toBe($draftUpdatedAtBeforePublish);

            /** @var PageContentSnapshotService $service */
            $service = app(PageContentSnapshotService::class);
            expect(
                $service->hasUnpublishedChanges(
                    $afterPublish['draft'],
                    $afterPublish['published'],
                ),
            )->toBeFalse();
        }

        // Verify About published pivot deduplication, hidden/inactive media retention, and delete protection
        $aboutAfter = loadPageLifecycleTokens(ContentDocument::KEY_ABOUT);
        $publishedSharedCount = DB::table('content_snapshot_media')
            ->where('snapshot_id', $aboutAfter['published']?->id)
            ->where('media_id', $newPublishedMedia->id)
            ->count();

        expect($publishedSharedCount)
            ->toBe(1)
            ->and(
                $aboutAfter['published']
                    ?->media()
                    ->pluck('media.id')
                    ->all(),
            )
            ->toContain($newPublishedMedia->id)
            ->toContain($inactiveItemMedia->id);

        expect(fn () => $mediaService->delete($newPublishedMedia))->toThrow(
            MediaInUseException::class,
        );
        expect(fn () => $mediaService->delete($inactiveItemMedia))->toThrow(
            MediaInUseException::class,
        );

        // Guest can now access newly published media via GET /media/{media}
        auth()->logout();
        $this->get(route('media.show', $newPublishedMedia))->assertOk();
        $this->get(route('media.show', $inactiveItemMedia))->assertOk();

        // Public website pages MUST still render development fixtures in NSV-04D1 (not DB published titles)
        $this->get(route('home'))
            ->assertOk()
            ->assertDontSee('PUBLISHED_DB_TITLE_home');
        $this->get(route('about'))
            ->assertOk()
            ->assertDontSee('PUBLISHED_DB_TITLE_about');
        $this->get(route('contact'))
            ->assertOk()
            ->assertDontSee('PUBLISHED_DB_TITLE_contact');
    },
);

test(
    'first publish creates published snapshot safely, repeated publish is a safe no-op, and canonical draft sync keeps draft consistent',
    function (): void {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create(['name' => 'First Publisher']);

        // Remove existing published snapshot on contact to simulate first publish
        $contactDoc = ContentDocument::query()
            ->where('key', ContentDocument::KEY_CONTACT)
            ->firstOrFail();
        $contactDoc->publishedSnapshot?->delete();

        $beforeFirst = loadPageLifecycleTokens(ContentDocument::KEY_CONTACT);
        expect($beforeFirst['published'])->toBeNull();

        // Inject raw unsanitized HTML in a text_image section directly in DB to verify canonical draft sync on publish
        $rawDraftContent = $beforeFirst['draft']->content;
        $rawDraftContent['seo']['title'] = 'First Publish Contact Title';
        $rawDraftContent['sections'][] = [
            'id' => Str::uuid()->toString(),
            'type' => 'text_image',
            'layout' => 'text_only',
            'is_visible' => true,
            'data' => [
                'heading' => 'Office Notes',
                'heading_highlight' => null,
                'body_html' => '<p>Reach out anytime.</p><script>evil()</script>',
                'media_id' => null,
                'media_alt' => null,
                'cta' => [
                    'label' => 'Home',
                    'url' => '  /  ',
                ],
            ],
        ];
        $beforeFirst['draft']->content = $rawDraftContent;
        $beforeFirst['draft']->save();

        $tokensForFirst = loadPageLifecycleTokens(ContentDocument::KEY_CONTACT);

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_CONTACT))
            ->post(route('admin.pages.publish', ContentDocument::KEY_CONTACT), [
                'concurrency_token' => $tokensForFirst['concurrency_token'],
                'lifecycle_token' => $tokensForFirst['lifecycle_token'],
            ])
            ->assertRedirect(
                route('admin.pages.edit', ContentDocument::KEY_CONTACT),
            )
            ->assertSessionHasNoErrors();

        $afterFirst = loadPageLifecycleTokens(ContentDocument::KEY_CONTACT);
        expect($afterFirst['published'])
            ->not->toBeNull()
            ->and($afterFirst['published']?->content['seo']['title'])
            ->toBe('First Publish Contact Title')
            ->and(
                $afterFirst['published']?->content['sections'][1]['data'][
                    'body_html'
                ],
            )
            ->toBe('<p>Reach out anytime.</p>')
            ->and(
                $afterFirst['draft']->content['sections'][1]['data'][
                    'body_html'
                ],
            )
            ->toBe('<p>Reach out anytime.</p>')
            ->and(
                $afterFirst['draft']->content['sections'][1]['data']['cta'][
                    'url'
                ],
            )
            ->toBe('/')
            ->and(
                ContentSnapshot::query()
                    ->where('document_id', $contactDoc->id)
                    ->count(),
            )
            ->toBe(2);

        $firstPublishedAt = $afterFirst['published']?->published_at?->format(
            'Y-m-d H:i:s.u',
        );
        $firstPublishedUpdatedAt = $afterFirst['published']?->updated_at?->format(
            'Y-m-d H:i:s.u',
        );

        // Advance clock and repeat publish with latest tokens -> safe no-op without mutating published_at
        $this->travel(5)->seconds();

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_CONTACT))
            ->post(route('admin.pages.publish', ContentDocument::KEY_CONTACT), [
                'concurrency_token' => $afterFirst['concurrency_token'],
                'lifecycle_token' => $afterFirst['lifecycle_token'],
            ])
            ->assertRedirect(
                route('admin.pages.edit', ContentDocument::KEY_CONTACT),
            )
            ->assertSessionHasNoErrors();

        $afterRepeat = loadPageLifecycleTokens(ContentDocument::KEY_CONTACT);
        expect(
            $afterRepeat['published']?->published_at?->format('Y-m-d H:i:s.u'),
        )
            ->toBe($firstPublishedAt)
            ->and(
                $afterRepeat['published']?->updated_at?->format(
                    'Y-m-d H:i:s.u',
                ),
            )
            ->toBe($firstPublishedUpdatedAt);
    },
);

test(
    'publish rejects invalid draft content, publish-only violations, and missing physical media without mutating published snapshot',
    function (): void {
        Storage::fake(Media::DISK_LOCAL);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create();
        $initial = loadPageLifecycleTokens(ContentDocument::KEY_HOME);
        $publishedContentBefore = $initial['published']?->content;
        $publishedAtBefore = $initial['published']?->published_at?->format(
            'Y-m-d H:i:s.u',
        );
        $publishedPivotsBefore = $initial['published']
            ?->media()
            ->pluck('media.id')
            ->sort()
            ->values()
            ->all();

        // 1. Visible clients section with only inactive items passes draft schema but fails publish readiness
        $draftMedia = Media::query()->firstOrFail();
        $clientsContent = $initial['draft']->content;
        $clientsContent['sections'][3]['is_visible'] = true;
        $clientsContent['sections'][3]['data']['items'] = [
            [
                'id' => Str::uuid()->toString(),
                'is_active' => false,
                'name' => 'Inactive Client',
                'logo_media_id' => $draftMedia->id,
                'logo_alt' => 'Inactive Client Logo',
                'url' => null,
            ],
        ];

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->put(route('admin.pages.draft.update', ContentDocument::KEY_HOME), [
                'concurrency_token' => $initial['concurrency_token'],
                'content' => $clientsContent,
            ])
            ->assertSessionHasNoErrors();

        $tokensAfterInactiveClient = loadPageLifecycleTokens(
            ContentDocument::KEY_HOME,
        );

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->post(route('admin.pages.publish', ContentDocument::KEY_HOME), [
                'concurrency_token' => $tokensAfterInactiveClient['concurrency_token'],
                'lifecycle_token' => $tokensAfterInactiveClient['lifecycle_token'],
            ])
            ->assertSessionHasErrors('content.sections.3.data.items');

        // 2. Missing essential section stored directly in DB draft -> rejected on publish
        $brokenEssential = $initial['draft']->content;
        array_shift($brokenEssential['sections']);
        $initial['draft']->content = $brokenEssential;
        $initial['draft']->save();

        $tokensAfterBrokenEssential = loadPageLifecycleTokens(
            ContentDocument::KEY_HOME,
        );

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->post(route('admin.pages.publish', ContentDocument::KEY_HOME), [
                'concurrency_token' => $tokensAfterBrokenEssential['concurrency_token'],
                'lifecycle_token' => $tokensAfterBrokenEssential['lifecycle_token'],
            ])
            ->assertSessionHasErrors('content.sections');

        // 3. Missing physical file on referenced media -> rejected on publish
        $missingFileMedia = Media::query()->create([
            'disk' => Media::DISK_LOCAL,
            'path' => 'media/uploads/2026/12/missing-for-publish.png',
            'original_name' => 'missing-for-publish.png',
            'mime_type' => 'image/png',
            'size' => 1024,
            'alt_text' => 'Missing file',
        ]);
        $brokenMediaContent = $publishedContentBefore;
        $brokenMediaContent['sections'][5]['data']['items'][0][
            'thumbnail_media_id'
        ] = $missingFileMedia->id;
        $brokenMediaContent['sections'][5]['data']['items'][0][
            'thumbnail_alt'
        ] = 'Broken thumb';
        $initial['draft']->content = $brokenMediaContent;
        $initial['draft']->save();

        $tokensAfterBrokenMedia = loadPageLifecycleTokens(
            ContentDocument::KEY_HOME,
        );

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->post(route('admin.pages.publish', ContentDocument::KEY_HOME), [
                'concurrency_token' => $tokensAfterBrokenMedia['concurrency_token'],
                'lifecycle_token' => $tokensAfterBrokenMedia['lifecycle_token'],
            ])
            ->assertSessionHasErrors(
                'content.sections.5.data.items.0.thumbnail_media_id',
            );

        // Published snapshot and pivots must remain untouched
        $afterFailedPublishes = loadPageLifecycleTokens(
            ContentDocument::KEY_HOME,
        );
        expect($afterFailedPublishes['published']?->content)
            ->toBe($publishedContentBefore)
            ->and(
                $afterFailedPublishes['published']?->published_at?->format(
                    'Y-m-d H:i:s.u',
                ),
            )
            ->toBe($publishedAtBefore)
            ->and(
                $afterFailedPublishes['published']
                    ?->media()
                    ->pluck('media.id')
                    ->sort()
                    ->values()
                    ->all(),
            )
            ->toBe($publishedPivotsBefore);
    },
);

test(
    'discard reverts persisted draft and pivots back to published without touching published snapshot or deleting physical media files',
    function (): void {
        Storage::fake(Media::DISK_LOCAL);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create(['name' => 'Discard Admin']);

        /** @var MediaService $mediaService */
        $mediaService = app(MediaService::class);
        $draftOnlyMedia = $mediaService->store(
            UploadedFile::fake()->image('discardable-draft.png', 160, 120),
            'Discardable Draft Media',
        );

        $initial = loadPageLifecycleTokens(ContentDocument::KEY_ABOUT);
        $publishedContentBefore = $initial['published']?->content;
        $publishedAtBefore = $initial['published']?->published_at?->format(
            'Y-m-d H:i:s.u',
        );
        $publishedUpdatedAtBefore = $initial['published']?->updated_at?->format(
            'Y-m-d H:i:s.u',
        );
        $publishedUpdatedByBefore = $initial['published']?->updated_by;
        $publishedPivotsBefore = $initial['published']
            ?->media()
            ->pluck('media.id')
            ->sort()
            ->values()
            ->all();

        // Save draft changes referencing $draftOnlyMedia
        $edited = $initial['draft']->content;
        $edited['seo']['title'] = 'TEMP_DRAFT_TO_DISCARD';
        $edited['sections'][1]['data']['image_media_id'] = $draftOnlyMedia->id;

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_ABOUT))
            ->put(route('admin.pages.draft.update', ContentDocument::KEY_ABOUT), [
                'concurrency_token' => $initial['concurrency_token'],
                'content' => $edited,
            ])
            ->assertSessionHasNoErrors();

        expect(fn () => $mediaService->delete($draftOnlyMedia))->toThrow(
            MediaInUseException::class,
        );

        $afterSave = loadPageLifecycleTokens(ContentDocument::KEY_ABOUT);
        $this->travel(3)->seconds();

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_ABOUT))
            ->post(route('admin.pages.discard', ContentDocument::KEY_ABOUT), [
                'concurrency_token' => $afterSave['concurrency_token'],
                'lifecycle_token' => $afterSave['lifecycle_token'],
            ])
            ->assertRedirect(
                route('admin.pages.edit', ContentDocument::KEY_ABOUT),
            )
            ->assertSessionHasNoErrors();

        $afterDiscard = loadPageLifecycleTokens(ContentDocument::KEY_ABOUT);

        expect($afterDiscard['draft']->content)
            ->toBe($publishedContentBefore)
            ->and($afterDiscard['draft']->updated_by)
            ->toBe($admin->id)
            ->and(
                $afterDiscard['draft']
                    ->media()
                    ->pluck('media.id')
                    ->sort()
                    ->values()
                    ->all(),
            )
            ->toBe($publishedPivotsBefore)
            ->and($afterDiscard['published']?->content)
            ->toBe($publishedContentBefore)
            ->and(
                $afterDiscard['published']?->published_at?->format(
                    'Y-m-d H:i:s.u',
                ),
            )
            ->toBe($publishedAtBefore)
            ->and(
                $afterDiscard['published']?->updated_at?->format(
                    'Y-m-d H:i:s.u',
                ),
            )
            ->toBe($publishedUpdatedAtBefore)
            ->and($afterDiscard['published']?->updated_by)
            ->toBe($publishedUpdatedByBefore)
            ->and(
                $afterDiscard['published']
                    ?->media()
                    ->pluck('media.id')
                    ->sort()
                    ->values()
                    ->all(),
            )
            ->toBe($publishedPivotsBefore)
            ->and(
                Storage::disk(Media::DISK_LOCAL)->exists($draftOnlyMedia->path),
            )
            ->toBeTrue();

        // Draft-only media relation was detached without deleting the physical file, so explicit Media Library delete now works
        $mediaService->delete($draftOnlyMedia);
        expect(
            Media::query()->whereKey($draftOnlyMedia->id)->exists(),
        )->toBeFalse();
    },
);

test(
    'discard rejects missing published snapshot, invalid keys, and missing document/draft cleanly',
    function (): void {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->post('/admin/pages/site_settings/discard', [
                'concurrency_token' => 'x',
                'lifecycle_token' => 'y',
            ])
            ->assertNotFound();

        $this->actingAs($admin)
            ->post('/admin/pages/unknown/discard', [
                'concurrency_token' => 'x',
                'lifecycle_token' => 'y',
            ])
            ->assertNotFound();

        // Remove published snapshot on contact -> discard must return clear validation error without mutating draft
        $contactDoc = ContentDocument::query()
            ->where('key', ContentDocument::KEY_CONTACT)
            ->firstOrFail();
        $contactDoc->publishedSnapshot?->delete();

        $state = loadPageLifecycleTokens(ContentDocument::KEY_CONTACT);
        $draftBefore = $state['draft']->content;

        $this->actingAs($admin)
            ->from(route('admin.pages.edit', ContentDocument::KEY_CONTACT))
            ->post(route('admin.pages.discard', ContentDocument::KEY_CONTACT), [
                'concurrency_token' => $state['concurrency_token'],
                'lifecycle_token' => $state['lifecycle_token'],
            ])
            ->assertSessionHasErrors('discard');

        expect($state['draft']->fresh()?->content)->toBe($draftBefore);
    },
);

test(
    'publish and discard transactions roll back completely when pivot synchronization fails',
    function (): void {
        Storage::fake(Media::DISK_LOCAL);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create(['name' => 'Rollback Admin']);

        /** @var MediaService $mediaService */
        $mediaService = app(MediaService::class);
        $newMedia = $mediaService->store(
            UploadedFile::fake()->image('rollback-pivot.png', 160, 120),
            'Rollback Pivot Media',
        );

        // Save draft change referencing $newMedia on About
        $initial = loadPageLifecycleTokens(ContentDocument::KEY_ABOUT);
        $edited = $initial['draft']->content;
        $edited['seo']['title'] = 'ROLLBACK_PUBLISH_TITLE';
        $edited['sections'][1]['data']['image_media_id'] = $newMedia->id;

        $this->actingAs($admin)
            ->put(route('admin.pages.draft.update', ContentDocument::KEY_ABOUT), [
                'concurrency_token' => $initial['concurrency_token'],
                'content' => $edited,
            ])
            ->assertSessionHasNoErrors();

        $beforePublish = loadPageLifecycleTokens(ContentDocument::KEY_ABOUT);
        $publishedContentBefore = $beforePublish['published']?->content;
        $publishedAtBefore = $beforePublish['published']?->published_at?->format(
            'Y-m-d H:i:s.u',
        );
        $publishedPivotsBefore = $beforePublish['published']
            ?->media()
            ->pluck('media.id')
            ->sort()
            ->values()
            ->all();

        $this->travel(4)->seconds();

        DB::statement(
            "CREATE TRIGGER fail_lifecycle_pivot_sync BEFORE INSERT ON content_snapshot_media BEGIN SELECT RAISE(ABORT, 'Simulated lifecycle pivot failure'); END;",
        );

        try {
            /** @var PageContentSnapshotService $service */
            $service = app(PageContentSnapshotService::class);

            // 1. Publish rollback
            expect(
                fn () => $service->publishDraft(
                    ContentDocument::KEY_ABOUT,
                    $beforePublish['concurrency_token'],
                    $beforePublish['lifecycle_token'],
                    $admin,
                ),
            )->toThrow(QueryException::class);

            $afterFailedPublish = loadPageLifecycleTokens(
                ContentDocument::KEY_ABOUT,
            );
            expect($afterFailedPublish['published']?->content)
                ->toBe($publishedContentBefore)
                ->and(
                    $afterFailedPublish['published']?->published_at?->format(
                        'Y-m-d H:i:s.u',
                    ),
                )
                ->toBe($publishedAtBefore)
                ->and(
                    $afterFailedPublish['published']
                        ?->media()
                        ->pluck('media.id')
                        ->sort()
                        ->values()
                        ->all(),
                )
                ->toBe($publishedPivotsBefore)
                ->and($afterFailedPublish['lifecycle_token'])
                ->toBe($beforePublish['lifecycle_token']);

            // 2. Discard rollback (detaches $newMedia and re-inserts old published media, triggering BEFORE INSERT abort)
            $draftUpdatedAtBefore = $beforePublish['draft']->updated_at?->format(
                'Y-m-d H:i:s.u',
            );
            $draftPivotsBefore = $beforePublish['draft']
                ->media()
                ->pluck('media.id')
                ->sort()
                ->values()
                ->all();

            expect(
                fn () => $service->discardDraft(
                    ContentDocument::KEY_ABOUT,
                    $beforePublish['concurrency_token'],
                    $beforePublish['lifecycle_token'],
                    $admin,
                ),
            )->toThrow(QueryException::class);

            $afterFailedDiscard = loadPageLifecycleTokens(
                ContentDocument::KEY_ABOUT,
            );
            expect($afterFailedDiscard['draft']->content)
                ->toBe($edited)
                ->and(
                    $afterFailedDiscard['draft']->updated_at?->format(
                        'Y-m-d H:i:s.u',
                    ),
                )
                ->toBe($draftUpdatedAtBefore)
                ->and($afterFailedDiscard['concurrency_token'])
                ->toBe($beforePublish['concurrency_token'])
                ->and(
                    $afterFailedDiscard['draft']
                        ->media()
                        ->pluck('media.id')
                        ->sort()
                        ->values()
                        ->all(),
                )
                ->toBe($draftPivotsBefore);
        } finally {
            DB::statement('DROP TRIGGER IF EXISTS fail_lifecycle_pivot_sync;');
        }
    },
);

test(
    'cross-operation concurrency tokens protect Save Draft, Publish, and Discard even within the same second and keep Pages, Preview Hub, and Dashboard consistent',
    function (): void {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $adminA = User::factory()->create(['name' => 'Admin A']);
        $adminB = User::factory()->create(['name' => 'Admin B']);

        $this->travelTo(now()->startOfSecond());

        // Tab A and Tab B load identical Home state
        $tabA = loadPageLifecycleTokens(ContentDocument::KEY_HOME);
        $tabB = $tabA;

        // 1. Tab A saves draft -> Tab B stale publish & stale discard must BOTH be rejected
        $draftEditA = $tabA['draft']->content;
        $draftEditA['seo']['title'] = 'Tab A Draft Edit';

        $this->actingAs($adminA)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->put(route('admin.pages.draft.update', ContentDocument::KEY_HOME), [
                'concurrency_token' => $tabA['concurrency_token'],
                'content' => $draftEditA,
            ])
            ->assertSessionHasNoErrors();

        $this->actingAs($adminB)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->post(route('admin.pages.publish', ContentDocument::KEY_HOME), [
                'concurrency_token' => $tabB['concurrency_token'],
                'lifecycle_token' => $tabB['lifecycle_token'],
            ])
            ->assertSessionHasErrors('concurrency_token');

        $this->actingAs($adminB)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->post(route('admin.pages.discard', ContentDocument::KEY_HOME), [
                'concurrency_token' => $tabB['concurrency_token'],
                'lifecycle_token' => $tabB['lifecycle_token'],
            ])
            ->assertSessionHasErrors('concurrency_token');

        // Dashboard, Pages Management, and Preview Hub must all report 1 unpublished page
        $this->actingAs($adminA)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page
                    ->where('unpublishedPagesCount', 1)
                    ->where('publishedPagesCount', 3),
            );

        $this->actingAs($adminA)
            ->get(route('admin.pages.index'))
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page
                    ->where('pages.0.has_unpublished_changes', true)
                    ->where('pages.0.draft_updated_by', 'Admin A'),
            );

        $this->actingAs($adminA)
            ->get(route('admin.preview.index'))
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page
                    ->component('admin/preview')
                    ->has('pages', 3)
                    ->where('pages.0.has_unpublished_changes', true),
            );

        // 2. Both Tab A and Tab B reload after Save Draft, then Tab A Publishes (without mutating draft!).
        // Same-second lifecycle_token MUST rotate so Tab B's stale Publish & Discard are rejected even though draft token did not change!
        $sharedAfterSave = loadPageLifecycleTokens(ContentDocument::KEY_HOME);

        $this->actingAs($adminA)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->post(route('admin.pages.publish', ContentDocument::KEY_HOME), [
                'concurrency_token' => $sharedAfterSave['concurrency_token'],
                'lifecycle_token' => $sharedAfterSave['lifecycle_token'],
            ])
            ->assertSessionHasNoErrors();

        $afterPublish = loadPageLifecycleTokens(ContentDocument::KEY_HOME);
        expect($afterPublish['concurrency_token'])
            ->toBe($sharedAfterSave['concurrency_token'])
            ->and($afterPublish['lifecycle_token'])
            ->not->toBe($sharedAfterSave['lifecycle_token']);

        // Tab B using pre-publish lifecycle_token -> rejected on BOTH Publish and Discard
        $this->actingAs($adminB)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->post(route('admin.pages.publish', ContentDocument::KEY_HOME), [
                'concurrency_token' => $sharedAfterSave['concurrency_token'],
                'lifecycle_token' => $sharedAfterSave['lifecycle_token'],
            ])
            ->assertSessionHasErrors('concurrency_token');

        $this->actingAs($adminB)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->post(route('admin.pages.discard', ContentDocument::KEY_HOME), [
                'concurrency_token' => $sharedAfterSave['concurrency_token'],
                'lifecycle_token' => $sharedAfterSave['lifecycle_token'],
            ])
            ->assertSessionHasErrors('concurrency_token');

        // Dashboard & Pages now show 0 unpublished pages and Admin A as publisher
        $this->actingAs($adminA)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page->where('unpublishedPagesCount', 0),
            );

        $this->actingAs($adminA)
            ->get(route('admin.pages.index'))
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page
                    ->where('pages.0.has_unpublished_changes', false)
                    ->where('pages.0.published_updated_by', 'Admin A'),
            );

        // 3. Tab A saves another draft edit, Tab B loads it, Tab A discards -> Tab B's stale Save Draft must be rejected
        $draftEdit2 = $afterPublish['draft']->content;
        $draftEdit2['seo']['title'] = 'Tab A Second Draft Edit';

        $this->actingAs($adminA)
            ->put(route('admin.pages.draft.update', ContentDocument::KEY_HOME), [
                'concurrency_token' => $afterPublish['concurrency_token'],
                'content' => $draftEdit2,
            ])
            ->assertSessionHasNoErrors();

        $beforeDiscard = loadPageLifecycleTokens(ContentDocument::KEY_HOME);

        $this->actingAs($adminA)
            ->post(route('admin.pages.discard', ContentDocument::KEY_HOME), [
                'concurrency_token' => $beforeDiscard['concurrency_token'],
                'lifecycle_token' => $beforeDiscard['lifecycle_token'],
            ])
            ->assertSessionHasNoErrors();

        $tabBStaleSave = $beforeDiscard['draft']->content;
        $tabBStaleSave['seo']['title'] = 'Tab B Stale Save After Discard';

        $this->actingAs($adminB)
            ->from(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->put(route('admin.pages.draft.update', ContentDocument::KEY_HOME), [
                'concurrency_token' => $beforeDiscard['concurrency_token'],
                'content' => $tabBStaleSave,
            ])
            ->assertSessionHasErrors('concurrency_token');
    },
);
