<?php

use App\Models\ContentDocument;
use App\Models\ContentSnapshot;
use App\Models\Media;
use App\Models\User;
use App\Services\MediaService;
use App\Services\PageContentSnapshotService;
use Database\Seeders\CmsContentSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

function publicTestConcurrencyToken(ContentSnapshot $snapshot): string
{
    return app(PageContentSnapshotService::class)->computeConcurrencyToken($snapshot);
}

function publicTestLifecycleToken(ContentSnapshot $draft, ?ContentSnapshot $published): string
{
    return app(PageContentSnapshotService::class)->computeLifecycleToken($draft, $published);
}

test('public home page renders published snapshot with expected inertia component', function () {
    Storage::fake(CmsContentSeeder::MEDIA_DISK);
    $this->seed(CmsContentSeeder::class);

    $response = $this->get(route('home'));

    $response
        ->assertOk()
        ->assertDontSee('noindex, nofollow', false);

    $response->assertInertia(fn (Assert $page) => $page
        ->component('public/home')
        ->where('isPreview', false)
        ->where('page.seo.title', 'Nusavera - Secure Digital Product Studio')
        ->has('page.sections')
        ->where('siteSettings.branding.site_name', 'Nusavera Teknologi')
        ->missing('draft')
        ->missing('previewMeta'),
    );
});

test('public about page renders published snapshot with expected inertia component', function () {
    Storage::fake(CmsContentSeeder::MEDIA_DISK);
    $this->seed(CmsContentSeeder::class);

    $response = $this->get(route('about'));

    $response
        ->assertOk()
        ->assertDontSee('noindex, nofollow', false);

    $response->assertInertia(fn (Assert $page) => $page
        ->component('public/about')
        ->where('isPreview', false)
        ->where('page.seo.title', 'About Nusavera - Secure Digital Product Studio')
        ->has('page.sections')
        ->missing('draft')
        ->missing('previewMeta'),
    );
});

test('public contact page renders published snapshot with expected inertia component', function () {
    Storage::fake(CmsContentSeeder::MEDIA_DISK);
    $this->seed(CmsContentSeeder::class);

    $response = $this->get(route('contact'));

    $response
        ->assertOk()
        ->assertDontSee('noindex, nofollow', false);

    $response->assertInertia(fn (Assert $page) => $page
        ->component('public/contact')
        ->where('isPreview', false)
        ->where('page.seo.title', 'Contact Nusavera - Start a Project')
        ->has('page.sections')
        ->missing('draft')
        ->missing('previewMeta'),
    );
});

test('inactive legacy html and php routes are not exposed', function (string $uri) {
    $response = $this->get($uri);

    $response->assertNotFound();
})->with([
    '/portfolio',
    '/portfolio.html',
    '/blog',
    '/blog.html',
    '/index.html',
    '/about.html',
    '/contacts.html',
    '/php/contact.php',
]);

test('public pages serve published page content and published global settings for guests and logged-in admins without reading drafts or writing to DB', function () {
    Storage::fake(CmsContentSeeder::MEDIA_DISK);
    $this->seed(CmsContentSeeder::class);

    $admin = User::factory()->create(['name' => 'Public Observer Admin']);

    // Put distinct draft secrets on all three pages + site_settings draft, and distinct published site_settings email
    foreach (ContentDocument::PAGE_KEYS as $key) {
        $doc = ContentDocument::query()->where('key', $key)->firstOrFail();
        $draftContent = $doc->draftSnapshot->content;
        $draftContent['seo']['title'] = "DRAFT_ONLY_SECRET_{$key}";
        $draftContent['seo']['description'] = "DRAFT_ONLY_DESC_{$key}";
        $doc->draftSnapshot->update(['content' => $draftContent]);
    }

    $settingsDoc = ContentDocument::query()
        ->where('key', ContentDocument::KEY_SITE_SETTINGS)
        ->firstOrFail();

    $draftSettings = $settingsDoc->draftSnapshot->content;
    $draftSettings['branding']['site_name'] = 'DRAFT_SECRET_BRAND';
    $draftSettings['contact']['email'] = 'draft-secret@example.test';
    $settingsDoc->draftSnapshot->update(['content' => $draftSettings]);

    $publishedSettings = $settingsDoc->publishedSnapshot->content;
    $publishedSettings['contact']['email'] = 'published-live@nusavera.test';
    $settingsDoc->publishedSnapshot->update(['content' => $publishedSettings]);

    foreach (['guest' => null, 'admin' => $admin] as $user) {
        if ($user instanceof User) {
            $this->actingAs($user);
        } else {
            auth()->logout();
        }

        DB::flushQueryLog();
        DB::enableQueryLog();

        foreach ([
            ['route' => 'home', 'key' => 'home', 'title' => 'Nusavera - Secure Digital Product Studio'],
            ['route' => 'about', 'key' => 'about', 'title' => 'About Nusavera - Secure Digital Product Studio'],
            ['route' => 'contact', 'key' => 'contact', 'title' => 'Contact Nusavera - Start a Project'],
        ] as $case) {
            $response = $this->get(route($case['route']));
            $html = (string) $response->getContent();

            $response
                ->assertOk()
                ->assertSee($case['title'], false)
                ->assertDontSee("DRAFT_ONLY_SECRET_{$case['key']}")
                ->assertDontSee("DRAFT_ONLY_DESC_{$case['key']}")
                ->assertDontSee('DRAFT_SECRET_BRAND')
                ->assertDontSee('draft-secret@example.test')
                ->assertDontSee('noindex, nofollow', false);

            expect($response->headers->get('X-Robots-Tag'))->toBeNull();
            expect($html)->toContain('published-live@nusavera.test');
            expect($html)->toContain('<meta name="description"');
        }

        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $writeQueries = array_filter($queries, static function (array $entry): bool {
            $sql = strtolower(ltrim($entry['query'] ?? ''));

            return str_starts_with($sql, 'insert ')
                || str_starts_with($sql, 'update ')
                || str_starts_with($sql, 'delete ');
        });

        expect($writeQueries)->toBe([]);
    }
});

test('public home reflects dynamic section order, new/deleted sections, hidden filtering, inactive item filtering, alt layouts, no N+1 media queries, and no path leakage', function () {
    Storage::fake(CmsContentSeeder::MEDIA_DISK);
    $this->seed(CmsContentSeeder::class);

    $admin = User::factory()->create(['name' => 'Layout Editor']);
    $mediaService = app(MediaService::class);
    $extraImage = $mediaService->store(
        UploadedFile::fake()->image('custom-feature.png', 200, 120),
        'Custom Feature Image',
    );

    $homeDoc = ContentDocument::query()
        ->where('key', ContentDocument::KEY_HOME)
        ->firstOrFail();

    $draft = $homeDoc->draftSnapshot;
    $content = $draft->content;
    $content['seo']['title'] = 'Updated Dynamic Home Title';
    $content['seo']['description'] = 'Updated dynamic description for SEO check.';
    $content['page_subtitle'] = 'Custom Dynamic Subtitle';

    // 1. Keep hero_carousel first, change layout variants, deactivate one tech item, hide advantages, reorder CTA above work_process, append text_image
    $sectionsByType = collect($content['sections'])->keyBy('type');

    $hero = $sectionsByType->get('hero_carousel');
    $hero['layout'] = 'centered_banner';

    $services = $sectionsByType->get('services');
    $services['layout'] = 'grid_2';

    $cta = $sectionsByType->get('cta');
    $cta['layout'] = 'banner_centered';

    $workProcess = $sectionsByType->get('work_process');
    $techStack = $sectionsByType->get('tech_stack');
    $techStack['data']['items'][0]['is_active'] = false;
    $deactivatedTechName = $techStack['data']['items'][0]['name'];

    $advantages = $sectionsByType->get('advantages');
    $advantages['is_visible'] = false;

    $addedSection = [
        'id' => '99999999-9999-4999-8999-999999990001',
        'type' => 'text_image',
        'layout' => 'image_right',
        'is_visible' => true,
        'data' => [
            'heading' => 'Dynamic Appended Text Image',
            'heading_highlight' => 'DYNAMIC_HIGHLIGHT',
            'body_html' => '<p>Verified <strong>published</strong> dynamic block.</p>',
            'media_id' => $extraImage->id,
            'media_alt' => 'Custom Published Alt',
            'cta' => [
                'label' => 'Explore More',
                'url' => '/about',
            ],
        ],
    ];

    // Omit portfolio_products & clients to verify deletion of non-essential sections works cleanly
    $content['sections'] = [
        $hero,
        $cta,
        $services,
        $techStack,
        $advantages,
        $workProcess,
        $addedSection,
    ];

    /** @var PageContentSnapshotService $service */
    $service = app(PageContentSnapshotService::class);
    $savedDraft = $service->saveDraft(
        ContentDocument::KEY_HOME,
        $content,
        publicTestConcurrencyToken($draft),
        $admin,
    );
    $service->publishDraft(
        ContentDocument::KEY_HOME,
        publicTestConcurrencyToken($savedDraft),
        publicTestLifecycleToken($savedDraft, $homeDoc->publishedSnapshot),
        $admin,
    );

    DB::flushQueryLog();
    DB::enableQueryLog();

    $response = $this->get(route('home'));

    $mediaQueries = array_filter(DB::getQueryLog(), static function (array $entry): bool {
        $sql = strtolower($entry['query'] ?? '');

        return str_contains($sql, 'from "media"') || str_contains($sql, 'from `media`');
    });
    DB::disableQueryLog();

    expect(count($mediaQueries))->toBeLessThanOrEqual(1);

    $response
        ->assertOk()
        ->assertSee('Updated Dynamic Home Title', false)
        ->assertDontSee($advantages['data']['heading'] ?? 'WHY NUSAVERA')
        ->assertDontSee($deactivatedTechName)
        ->assertDontSee($extraImage->path)
        ->assertDontSee('"disk"');

    $response->assertInertia(fn (Assert $page) => $page
        ->component('public/home')
        ->where('page.seo.title', 'Updated Dynamic Home Title')
        ->where('page.seo.description', 'Updated dynamic description for SEO check.')
        ->where('page.page_subtitle', 'Custom Dynamic Subtitle')
        ->has('page.sections', 6) // advantages filtered out
        ->where('page.sections.0.type', 'hero_carousel')
        ->where('page.sections.1.type', 'cta')
        ->where('page.sections.1.layout', 'banner_centered')
        ->where('page.sections.2.type', 'services')
        ->where('page.sections.2.layout', 'grid_2')
        ->where('page.sections.5.type', 'text_image')
        ->where('page.sections.5.data.media_url', route('media.show', $extraImage, false))
        ->where('page.sections.5.data.media_alt', 'Custom Published Alt'),
    );
});

test('public media serving follows published pivots and missing physical files degrade gracefully without draft fallback', function () {
    Storage::fake(CmsContentSeeder::MEDIA_DISK);
    $this->seed(CmsContentSeeder::class);

    $admin = User::factory()->create(['name' => 'Media Governance Admin']);
    $mediaService = app(MediaService::class);

    $draftOnlyImage = $mediaService->store(
        UploadedFile::fake()->image('draft-only.png', 120, 90),
        'Draft Only Img',
    );
    $unusedImage = $mediaService->store(
        UploadedFile::fake()->image('unused.png', 120, 90),
        'Unused Img',
    );
    $publishedImage = $mediaService->store(
        UploadedFile::fake()->image('will-unpublish.png', 160, 100),
        'Live Text Image',
    );

    // Attach publishedImage to Contact via save + publish
    $contactDoc = ContentDocument::query()
        ->where('key', ContentDocument::KEY_CONTACT)
        ->firstOrFail();
    $contactDraft = $contactDoc->draftSnapshot;
    $contactContent = $contactDraft->content;
    $contactContent['sections'][] = [
        'id' => '88888888-8888-4888-8888-888888880001',
        'type' => 'text_image',
        'layout' => 'image_left',
        'is_visible' => true,
        'data' => [
            'heading' => 'Media Coverage Test',
            'heading_highlight' => null,
            'body_html' => '<p>Attached media verification.</p>',
            'media_id' => $publishedImage->id,
            'media_alt' => 'Live Text Image',
            'cta' => null,
        ],
    ];

    /** @var PageContentSnapshotService $service */
    $service = app(PageContentSnapshotService::class);
    $saved = $service->saveDraft(
        ContentDocument::KEY_CONTACT,
        $contactContent,
        publicTestConcurrencyToken($contactDraft),
        $admin,
    );
    ['published' => $published] = $service->publishDraft(
        ContentDocument::KEY_CONTACT,
        publicTestConcurrencyToken($saved),
        publicTestLifecycleToken($saved, $contactDoc->publishedSnapshot),
        $admin,
    );

    // Unused & draft-only remain inaccessible to guests; published media is accessible to guests
    $this->get(route('media.show', $unusedImage))->assertNotFound();
    $this->get(route('media.show', $draftOnlyImage))->assertNotFound();
    $this->get(route('media.show', $publishedImage))->assertOk();

    // Also attach draftOnlyImage ONLY to contact draft (NOT published) and delete physical file of publishedImage
    $contactWithDraftMedia = $published->content;
    $contactWithDraftMedia['sections'][1]['data']['media_id'] = $draftOnlyImage->id;
    $service->saveDraft(
        ContentDocument::KEY_CONTACT,
        $contactWithDraftMedia,
        publicTestConcurrencyToken($contactDoc->draftSnapshot->fresh()),
        $admin,
    );

    Storage::disk($publishedImage->disk)->delete($publishedImage->path);

    // Contact page MUST still render 200 without leaking missing path or falling back to draftOnlyImage
    $degradedResponse = $this->get(route('contact'));
    $degradedResponse->assertOk();
    $degradedResponse->assertInertia(fn (Assert $page) => $page
        ->where('page.sections.1.data.media_url', null),
    );
    expect(Media::query()->whereKey($publishedImage->id)->exists())->toBeTrue();

    // Unpublish reference by publishing a clean contact snapshot without extra text_image -> guest loses access to publishedImage AND draftOnlyImage still blocked
    $reverted = $published->content;
    array_pop($reverted['sections']);
    $freshDraftAfterMedia = $contactDoc->draftSnapshot->fresh();
    $savedReverted = $service->saveDraft(
        ContentDocument::KEY_CONTACT,
        $reverted,
        publicTestConcurrencyToken($freshDraftAfterMedia),
        $admin,
    );
    $service->publishDraft(
        ContentDocument::KEY_CONTACT,
        publicTestConcurrencyToken($savedReverted),
        publicTestLifecycleToken($savedReverted, $contactDoc->publishedSnapshot->fresh()),
        $admin,
    );

    $this->get(route('media.show', $publishedImage))->assertNotFound();
});

test('missing or invalid published content returns controlled 503 response without leaking draft, fixtures, or error internals', function (Closure $corruptState) {
    Storage::fake(CmsContentSeeder::MEDIA_DISK);
    $this->seed(CmsContentSeeder::class);

    $homeDoc = ContentDocument::query()
        ->where('key', ContentDocument::KEY_HOME)
        ->firstOrFail();

    $draftContent = $homeDoc->draftSnapshot->content;
    $draftContent['seo']['title'] = 'DRAFT_SHOULD_NEVER_LEAK';
    $homeDoc->draftSnapshot->update(['content' => $draftContent]);

    $corruptState();

    $docCountBefore = ContentDocument::query()->count();
    $snapshotCountBefore = ContentSnapshot::query()->count();

    $response = $this->get(route('home'));
    $body = (string) $response->getContent();

    $response->assertStatus(503);
    expect($response->headers->get('Cache-Control'))->toContain('no-store');
    expect($body)
        ->not->toContain('DRAFT_SHOULD_NEVER_LEAK')
        ->not->toContain('Stack trace')
        ->not->toContain('SQLSTATE')
        ->not->toContain('PageContentSnapshotService')
        ->not->toContain('Nusavera - Secure Digital Product Studio');

    expect(ContentDocument::query()->count())
        ->toBe($docCountBefore)
        ->and(ContentSnapshot::query()->count())
        ->toBe($snapshotCountBefore);
})->with([
    'missing home document' => [
        function (): void {
            ContentSnapshot::query()
                ->whereHas('document', fn ($q) => $q->where('key', ContentDocument::KEY_HOME))
                ->delete();
            ContentDocument::query()->where('key', ContentDocument::KEY_HOME)->delete();
        },
    ],
    'missing published home snapshot' => [
        function (): void {
            ContentDocument::query()
                ->where('key', ContentDocument::KEY_HOME)
                ->firstOrFail()
                ->publishedSnapshot
                ?->delete();
        },
    ],
    'missing published site_settings snapshot' => [
        function (): void {
            ContentDocument::query()
                ->where('key', ContentDocument::KEY_SITE_SETTINGS)
                ->firstOrFail()
                ->publishedSnapshot
                ?->delete();
        },
    ],
    'unsupported schema_version on published home' => [
        function (): void {
            $published = ContentDocument::query()
                ->where('key', ContentDocument::KEY_HOME)
                ->firstOrFail()
                ->publishedSnapshot;
            $content = $published->content;
            $content['schema_version'] = 99;
            $published->update(['content' => $content]);
        },
    ],
    'invalid published site_settings structure' => [
        function (): void {
            $publishedSettings = ContentDocument::query()
                ->where('key', ContentDocument::KEY_SITE_SETTINGS)
                ->firstOrFail()
                ->publishedSnapshot;
            $publishedSettings->update(['content' => ['schema_version' => 1]]);
        },
    ],
    'missing essential hero_carousel section on published home' => [
        function (): void {
            $published = ContentDocument::query()
                ->where('key', ContentDocument::KEY_HOME)
                ->firstOrFail()
                ->publishedSnapshot;
            $content = $published->content;
            $content['sections'] = array_values(
                array_filter(
                    $content['sections'],
                    static fn (array $section): bool => $section['type'] !== 'hero_carousel',
                ),
            );
            $published->update(['content' => $content]);
        },
    ],
]);

test('end-to-end editorial lifecycle saves draft, isolates preview, updates public after publish, and isolates subsequent discard', function (string $pageKey, string $routeName) {
    Storage::fake(CmsContentSeeder::MEDIA_DISK);
    $this->seed(CmsContentSeeder::class);

    $admin = User::factory()->create(['name' => 'Lifecycle Integrator']);
    $service = app(PageContentSnapshotService::class);

    $doc = ContentDocument::query()->where('key', $pageKey)->firstOrFail();
    $initialPublishedTitle = $doc->publishedSnapshot->content['seo']['title'];

    $draftV1 = $doc->draftSnapshot->content;
    $draftV1['seo']['title'] = "V1_PUBLISHED_{$pageKey}";

    $this->actingAs($admin)
        ->put(route('admin.pages.draft.update', $pageKey), [
            'concurrency_token' => $service->computeConcurrencyToken($doc->draftSnapshot),
            'content' => $draftV1,
        ])
        ->assertRedirect(route('admin.pages.edit', $pageKey));

    // Public still serves initial title while Private Preview already renders V1 draft
    auth()->logout();
    $this->get(route($routeName))
        ->assertOk()
        ->assertSee($initialPublishedTitle, false)
        ->assertDontSee("V1_PUBLISHED_{$pageKey}");

    $this->actingAs($admin)
        ->get(route('admin.pages.preview', $pageKey))
        ->assertOk()
        ->assertSee("V1_PUBLISHED_{$pageKey}");

    // Publish V1 -> Public immediately updates
    $doc->refresh();
    $this->actingAs($admin)
        ->post(route('admin.pages.publish', $pageKey), [
            'concurrency_token' => $service->computeConcurrencyToken($doc->draftSnapshot),
            'lifecycle_token' => $service->computeLifecycleToken($doc->draftSnapshot, $doc->publishedSnapshot),
        ])
        ->assertRedirect(route('admin.pages.edit', $pageKey));

    auth()->logout();
    $this->get(route($routeName))
        ->assertOk()
        ->assertSee("V1_PUBLISHED_{$pageKey}", false);

    // Edit draft to V2 then discard -> Public stays V1_PUBLISHED, preview reverts to V1_PUBLISHED
    $doc->refresh();
    $draftV2 = $doc->draftSnapshot->content;
    $draftV2['seo']['title'] = "V2_DISCARDED_{$pageKey}";

    $this->actingAs($admin)
        ->put(route('admin.pages.draft.update', $pageKey), [
            'concurrency_token' => $service->computeConcurrencyToken($doc->draftSnapshot),
            'content' => $draftV2,
        ])
        ->assertRedirect(route('admin.pages.edit', $pageKey));

    $doc->refresh();
    $this->actingAs($admin)
        ->post(route('admin.pages.discard', $pageKey), [
            'concurrency_token' => $service->computeConcurrencyToken($doc->draftSnapshot),
            'lifecycle_token' => $service->computeLifecycleToken($doc->draftSnapshot, $doc->publishedSnapshot),
        ])
        ->assertRedirect(route('admin.pages.edit', $pageKey));

    $this->actingAs($admin)
        ->get(route('admin.pages.preview', $pageKey))
        ->assertOk()
        ->assertSee("V1_PUBLISHED_{$pageKey}")
        ->assertDontSee("V2_DISCARDED_{$pageKey}");

    auth()->logout();
    $this->get(route($routeName))
        ->assertOk()
        ->assertSee("V1_PUBLISHED_{$pageKey}", false)
        ->assertDontSee("V2_DISCARDED_{$pageKey}");
})->with([
    'home' => [ContentDocument::KEY_HOME, 'home'],
    'about' => [ContentDocument::KEY_ABOUT, 'about'],
    'contact' => [ContentDocument::KEY_CONTACT, 'contact'],
]);

test('public routes resolve all registered alternative layouts, visible clients media, and hardened published SVG serving', function () {
    Storage::fake(CmsContentSeeder::MEDIA_DISK);
    $this->seed(CmsContentSeeder::class);

    $admin = User::factory()->create(['name' => 'Layout Verifier']);
    $mediaService = app(MediaService::class);
    $clientLogo = $mediaService->store(
        UploadedFile::fake()->image('partner-logo.png', 160, 80),
        'Partner Logo',
    );
    /** @var PageContentSnapshotService $service */
    $service = app(PageContentSnapshotService::class);

    // 1. Activate visible clients section and switch remaining home sections to alternative layouts
    $homeDoc = ContentDocument::query()->where('key', ContentDocument::KEY_HOME)->firstOrFail();
    $homeContent = $homeDoc->draftSnapshot->content;
    foreach ($homeContent['sections'] as &$section) {
        if ($section['type'] === 'clients') {
            $section['is_visible'] = true;
            $section['layout'] = 'logo_grid_3';
            $section['data']['items'] = [
                [
                    'id' => 'aaaa1111-1111-4111-8111-111111110001',
                    'is_active' => true,
                    'name' => 'Partner Corp',
                    'logo_media_id' => $clientLogo->id,
                    'logo_alt' => 'Partner Corp Logo',
                    'url' => 'https://example.test',
                ],
            ];
        } else {
            $section['layout'] = match ($section['type']) {
                'work_process' => 'horizontal_steps',
                'tech_stack' => 'grid_compact',
                'portfolio_products' => 'three_col_cards',
                'advantages' => 'grid_2',
                default => $section['layout'],
            };
        }
    }
    unset($section);
    $savedHome = $service->saveDraft(
        ContentDocument::KEY_HOME,
        $homeContent,
        publicTestConcurrencyToken($homeDoc->draftSnapshot),
        $admin,
    );
    $service->publishDraft(
        ContentDocument::KEY_HOME,
        publicTestConcurrencyToken($savedHome),
        publicTestLifecycleToken($savedHome, $homeDoc->publishedSnapshot),
        $admin,
    );

    // 2. Switch About alternative layouts
    $aboutDoc = ContentDocument::query()->where('key', ContentDocument::KEY_ABOUT)->firstOrFail();
    $aboutContent = $aboutDoc->draftSnapshot->content;
    foreach ($aboutContent['sections'] as &$section) {
        $section['layout'] = match ($section['type']) {
            'about_hero' => 'top_banner',
            'studio_intro' => 'text_left_image_right',
            'vision_mission' => 'stacked',
            'company_values' => 'list_only',
            default => $section['layout'],
        };
    }
    unset($section);
    $savedAbout = $service->saveDraft(
        ContentDocument::KEY_ABOUT,
        $aboutContent,
        publicTestConcurrencyToken($aboutDoc->draftSnapshot),
        $admin,
    );
    $service->publishDraft(
        ContentDocument::KEY_ABOUT,
        publicTestConcurrencyToken($savedAbout),
        publicTestLifecycleToken($savedAbout, $aboutDoc->publishedSnapshot),
        $admin,
    );

    // 3. Switch Contact to split_card_and_map + append text_only text_image
    $contactDoc = ContentDocument::query()->where('key', ContentDocument::KEY_CONTACT)->firstOrFail();
    $contactContent = $contactDoc->draftSnapshot->content;
    $contactContent['sections'][0]['layout'] = 'split_card_and_map';
    $contactContent['sections'][] = [
        'id' => 'bbbb2222-2222-4222-8222-222222220001',
        'type' => 'text_image',
        'layout' => 'text_only',
        'is_visible' => true,
        'data' => [
            'heading' => 'Office Hours',
            'heading_highlight' => null,
            'body_html' => '<p>Monday to Friday.</p>',
            'media_id' => null,
            'media_alt' => null,
            'cta' => null,
        ],
    ];
    $savedContact = $service->saveDraft(
        ContentDocument::KEY_CONTACT,
        $contactContent,
        publicTestConcurrencyToken($contactDoc->draftSnapshot),
        $admin,
    );
    $service->publishDraft(
        ContentDocument::KEY_CONTACT,
        publicTestConcurrencyToken($savedContact),
        publicTestLifecycleToken($savedContact, $contactDoc->publishedSnapshot),
        $admin,
    );

    auth()->logout();

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('page.sections.2.layout', 'horizontal_steps')
            ->where('page.sections.3.type', 'clients')
            ->where('page.sections.3.layout', 'logo_grid_3')
            ->where('page.sections.3.data.items.0.logo_url', route('media.show', $clientLogo, false))
            ->where('page.sections.4.layout', 'grid_compact')
            ->where('page.sections.5.layout', 'three_col_cards')
            ->where('page.sections.6.layout', 'grid_2'),
        );

    $this->get(route('about'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('page.sections.0.layout', 'top_banner')
            ->where('page.sections.1.layout', 'text_left_image_right')
            ->where('page.sections.2.layout', 'stacked')
            ->where('page.sections.3.layout', 'list_only'),
        );

    $this->get(route('contact'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('page.sections.0.layout', 'split_card_and_map')
            ->where('page.sections.1.type', 'text_image')
            ->where('page.sections.1.layout', 'text_only'),
        );

    $publishedSvg = Media::query()->where('mime_type', 'image/svg+xml')->firstOrFail();
    $svgResponse = $this->get(route('media.show', $publishedSvg));
    $svgResponse->assertOk();
    expect($svgResponse->headers->get('Content-Type'))->toContain('image/svg+xml');
    expect($svgResponse->headers->get('Content-Security-Policy'))->toContain('sandbox');
    expect($svgResponse->headers->get('X-Content-Type-Options'))->toBe('nosniff');
});
