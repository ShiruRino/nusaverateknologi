<?php

use App\Models\ContentDocument;
use App\Models\ContentSnapshot;
use App\Models\Media;
use App\Models\User;
use Database\Seeders\CmsContentSeeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

test(
    'guests and unverified users cannot access page management or page editor routes',
    function () {
        $this->get(route('admin.pages.index'))->assertRedirect(route('login'));

        foreach (ContentDocument::PAGE_KEYS as $key) {
            $this->get(route('admin.pages.edit', $key))->assertRedirect(
                route('login'),
            );
        }

        $unverified = User::factory()->unverified()->create();

        $this->actingAs($unverified)
            ->get(route('admin.pages.index'))
            ->assertRedirect(route('verification.notice'));

        foreach (ContentDocument::PAGE_KEYS as $key) {
            $this->actingAs($unverified)
                ->get(route('admin.pages.edit', $key))
                ->assertRedirect(route('verification.notice'));
        }
    },
);

test(
    'verified admin sees strictly the three fixed cms pages backed by database snapshots without mutating database',
    function () {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create();

        $initialDocumentCount = ContentDocument::query()->count();
        $initialSnapshotCount = ContentSnapshot::query()->count();
        $initialMediaCount = Media::query()->count();

        $response = $this->actingAs($admin)->get(route('admin.pages.index'));

        $response->assertOk();
        $response->assertInertia(
            fn (Assert $page) => $page
                ->component('admin/pages')
                ->has('pages', 3)
                ->where('pages.0.key', ContentDocument::KEY_HOME)
                ->where('pages.0.path', '/')
                ->where('pages.0.essential_section', 'hero_carousel')
                ->where('pages.0.has_document', true)
                ->where('pages.0.has_draft', true)
                ->where('pages.0.is_published', true)
                ->where('pages.0.has_unpublished_changes', false)
                ->where('pages.0.draft_section_count', 8)
                ->where('pages.0.draft_visible_section_count', 7)
                ->where('pages.0.published_section_count', 8)
                ->where('pages.1.key', ContentDocument::KEY_ABOUT)
                ->where('pages.1.path', '/about')
                ->where('pages.1.essential_section', 'about_hero')
                ->where('pages.1.has_document', true)
                ->where('pages.1.has_draft', true)
                ->where('pages.1.is_published', true)
                ->where('pages.1.has_unpublished_changes', false)
                ->where('pages.1.draft_section_count', 4)
                ->where('pages.1.draft_visible_section_count', 4)
                ->where('pages.2.key', ContentDocument::KEY_CONTACT)
                ->where('pages.2.path', '/contact')
                ->where('pages.2.essential_section', 'contact')
                ->where('pages.2.has_document', true)
                ->where('pages.2.has_draft', true)
                ->where('pages.2.is_published', true)
                ->where('pages.2.has_unpublished_changes', false)
                ->where('pages.2.draft_section_count', 1)
                ->where('pages.2.draft_visible_section_count', 1),
        );

        expect(ContentDocument::query()->count())
            ->toBe($initialDocumentCount)
            ->and(ContentSnapshot::query()->count())
            ->toBe($initialSnapshotCount)
            ->and(Media::query()->count())
            ->toBe($initialMediaCount);
    },
);

test(
    'page editor loads draft sections, published metadata, and safe media references without writing to database',
    function (string $key, int $expectedSectionCount) {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create();

        $initialDocumentCount = ContentDocument::query()->count();
        $initialSnapshotCount = ContentSnapshot::query()->count();

        $response = $this->actingAs($admin)->get(
            route('admin.pages.edit', $key),
        );

        $response->assertOk();
        $response->assertInertia(function (Assert $page) use (
            $key,
            $expectedSectionCount,
        ) {
            $page
                ->component('admin/pages/edit')
                ->where('page.key', $key)
                ->where('page.has_document', true)
                ->where('page.has_draft', true)
                ->where('page.is_published', true)
                ->where('page.has_unpublished_changes', false)
                ->where('draft.state', ContentSnapshot::STATE_DRAFT)
                ->has('draft.concurrency_token')
                ->has('draft.content.sections', $expectedSectionCount)
                ->where('published.state', ContentSnapshot::STATE_PUBLISHED)
                ->where('published.section_count', $expectedSectionCount)
                ->missing('published.content');
        });

        if ($key === ContentDocument::KEY_HOME) {
            $homeMediaIds = CmsContentSeeder::extractMediaIds(
                ContentDocument::query()
                    ->where('key', ContentDocument::KEY_HOME)
                    ->firstOrFail()->draftSnapshot->content,
            );
            $firstMediaId = (string) $homeMediaIds[0];

            $response->assertInertia(
                fn (Assert $page) => $page->has(
                    "mediaReferences.{$firstMediaId}",
                    fn (Assert $media) => $media
                        ->where('id', (int) $firstMediaId)
                        ->has('original_name')
                        ->has('mime_type')
                        ->has('size')
                        ->has('alt_text')
                        ->where(
                            'url',
                            route('media.show', (int) $firstMediaId, false),
                        )
                        ->missing('disk')
                        ->missing('path'),
                ),
            );
        }

        expect(ContentDocument::query()->count())
            ->toBe($initialDocumentCount)
            ->and(ContentSnapshot::query()->count())
            ->toBe($initialSnapshotCount);
    },
)->with([
    'home' => [ContentDocument::KEY_HOME, 8],
    'about' => [ContentDocument::KEY_ABOUT, 4],
    'contact' => [ContentDocument::KEY_CONTACT, 1],
]);

test(
    'page editor rejects site_settings and unknown keys with 404',
    function () {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->get('/admin/pages/site_settings/edit')
            ->assertNotFound();

        $this->actingAs($admin)
            ->get('/admin/pages/unknown-page/edit')
            ->assertNotFound();
    },
);

test(
    'unpublished change detection compares normalized json content rather than timestamps or associative key order',
    function () {
        $admin = User::factory()->create(['name' => 'Editor Admin']);

        $home = ContentDocument::query()->create([
            'key' => ContentDocument::KEY_HOME,
            'type' => ContentDocument::TYPE_PAGE,
        ]);

        $publishedContent = [
            'schema_version' => 1,
            'seo' => [
                'title' => 'Published Home Title',
                'description' => 'Published home description.',
            ],
            'page_subtitle' => 'Published subtitle',
            'sections' => [
                [
                    'id' => 'sec-hero',
                    'type' => 'hero_carousel',
                    'layout' => 'default',
                    'is_visible' => true,
                    'data' => [
                        'heading' => 'Hero Heading',
                        'eyebrow' => 'Eyebrow',
                    ],
                ],
            ],
        ];

        $reorderedIdenticalDraftContent = [
            'sections' => [
                [
                    'data' => [
                        'eyebrow' => 'Eyebrow',
                        'heading' => 'Hero Heading',
                    ],
                    'is_visible' => true,
                    'layout' => 'default',
                    'type' => 'hero_carousel',
                    'id' => 'sec-hero',
                ],
            ],
            'page_subtitle' => 'Published subtitle',
            'seo' => [
                'description' => 'Published home description.',
                'title' => 'Published Home Title',
            ],
            'schema_version' => 1,
        ];

        $published = ContentSnapshot::query()->create([
            'document_id' => $home->id,
            'state' => ContentSnapshot::STATE_PUBLISHED,
            'content' => $publishedContent,
            'published_at' => Carbon::parse('2026-12-10 08:00:00'),
            'updated_by' => $admin->id,
        ]);
        $published
            ->forceFill(['updated_at' => Carbon::parse('2026-12-10 08:00:00')])
            ->saveQuietly();

        $draft = ContentSnapshot::query()->create([
            'document_id' => $home->id,
            'state' => ContentSnapshot::STATE_DRAFT,
            'content' => $reorderedIdenticalDraftContent,
            'published_at' => null,
            'updated_by' => $admin->id,
        ]);
        $draft
            ->forceFill(['updated_at' => Carbon::parse('2026-12-10 10:30:00')])
            ->saveQuietly();

        // Same normalized content despite newer draft timestamp and reordered keys => synced.
        $this->actingAs($admin)
            ->get(route('admin.pages.index'))
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page
                    ->where('pages.0.has_unpublished_changes', false)
                    ->where('pages.0.draft_updated_by', 'Editor Admin'),
            );

        $this->actingAs($admin)
            ->get(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page
                    ->where('page.has_unpublished_changes', false)
                    ->where('draft.content.seo.title', 'Published Home Title'),
            );

        // Mutate draft content with an older updated_at than published => must still detect diff and keep draft isolated.
        $modifiedDraftContent = $reorderedIdenticalDraftContent;
        $modifiedDraftContent['seo']['title'] = 'Updated Draft Title';
        $draft
            ->forceFill([
                'content' => $modifiedDraftContent,
                'updated_at' => Carbon::parse('2026-12-10 07:00:00'),
            ])
            ->saveQuietly();

        $this->actingAs($admin)
            ->get(route('admin.pages.index'))
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page->where(
                    'pages.0.has_unpublished_changes',
                    true,
                ),
            );

        $this->actingAs($admin)
            ->get(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page
                    ->where('page.has_unpublished_changes', true)
                    ->where('draft.content.seo.title', 'Updated Draft Title')
                    ->where('published.section_count', 1),
            );
    },
);

test(
    'draft without published snapshot is marked unpublished with pending changes',
    function () {
        $admin = User::factory()->create();

        $about = ContentDocument::query()->create([
            'key' => ContentDocument::KEY_ABOUT,
            'type' => ContentDocument::TYPE_PAGE,
        ]);

        ContentSnapshot::query()->create([
            'document_id' => $about->id,
            'state' => ContentSnapshot::STATE_DRAFT,
            'content' => [
                'schema_version' => 1,
                'seo' => [
                    'title' => 'About Draft',
                    'description' => 'Draft desc',
                ],
                'page_subtitle' => 'Draft subtitle',
                'sections' => [
                    [
                        'id' => 'sec-about-hero',
                        'type' => 'about_hero',
                        'layout' => 'default',
                        'is_visible' => true,
                        'data' => ['title' => 'About Hero'],
                    ],
                ],
            ],
            'published_at' => null,
            'updated_by' => $admin->id,
        ]);

        $this->actingAs($admin)
            ->get(route('admin.pages.index'))
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page
                    ->where('pages.1.key', ContentDocument::KEY_ABOUT)
                    ->where('pages.1.has_document', true)
                    ->where('pages.1.has_draft', true)
                    ->where('pages.1.is_published', false)
                    ->where('pages.1.has_unpublished_changes', true),
            );

        $this->actingAs($admin)
            ->get(route('admin.pages.edit', ContentDocument::KEY_ABOUT))
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page
                    ->where('page.is_published', false)
                    ->where('page.has_unpublished_changes', true)
                    ->where('published', null)
                    ->where('draft.content.seo.title', 'About Draft'),
            );
    },
);

test(
    'missing documents and missing draft snapshots render safely without creating rows on open',
    function () {
        $admin = User::factory()->create();

        $contact = ContentDocument::query()->create([
            'key' => ContentDocument::KEY_CONTACT,
            'type' => ContentDocument::TYPE_PAGE,
        ]);

        ContentSnapshot::query()->create([
            'document_id' => $contact->id,
            'state' => ContentSnapshot::STATE_PUBLISHED,
            'content' => [
                'schema_version' => 1,
                'seo' => ['title' => 'Contact Live', 'description' => 'Live'],
                'page_subtitle' => 'Live subtitle',
                'sections' => [],
            ],
            'published_at' => now(),
        ]);

        $this->actingAs($admin)
            ->get(route('admin.pages.index'))
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page
                    ->where('pages.0.has_document', false)
                    ->where('pages.0.has_draft', false)
                    ->where('pages.0.is_published', false)
                    ->where('pages.2.has_document', true)
                    ->where('pages.2.has_draft', false)
                    ->where('pages.2.is_published', true)
                    ->where('pages.2.has_unpublished_changes', false),
            );

        $this->actingAs($admin)
            ->get(route('admin.pages.edit', ContentDocument::KEY_HOME))
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page
                    ->where('page.has_document', false)
                    ->where('page.has_draft', false)
                    ->where('draft', null)
                    ->where('published', null),
            );

        $this->actingAs($admin)
            ->get(route('admin.pages.edit', ContentDocument::KEY_CONTACT))
            ->assertOk()
            ->assertInertia(
                fn (Assert $page) => $page
                    ->where('page.has_document', true)
                    ->where('page.has_draft', false)
                    ->where('page.is_published', true)
                    ->where('draft', null)
                    ->where(
                        'published.state',
                        ContentSnapshot::STATE_PUBLISHED,
                    ),
            );

        expect(ContentDocument::query()->count())
            ->toBe(1)
            ->and(ContentSnapshot::query()->count())
            ->toBe(1);
    },
);

test(
    'public pages remain unaffected and accessible to guests without leaking cms draft data',
    function () {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $home = ContentDocument::query()
            ->where('key', ContentDocument::KEY_HOME)
            ->firstOrFail();
        $draft = $home->draftSnapshot;
        $content = $draft->content;
        $content['seo']['title'] = 'SECRET_DRAFT_MARKER_ONLY';
        $draft->update(['content' => $content]);

        $this->get(route('home'))
            ->assertOk()
            ->assertDontSee('SECRET_DRAFT_MARKER_ONLY');

        $this->get(route('about'))->assertOk();
        $this->get(route('contact'))->assertOk();
    },
);

test(
    'page editor resolves all draft media references for builder forms and exposes validated draft persistence endpoint',
    function () {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $admin = User::factory()->create();

        foreach (ContentDocument::PAGE_KEYS as $key) {
            $document = ContentDocument::query()
                ->where('key', $key)
                ->firstOrFail();
            $expectedMediaIds = CmsContentSeeder::extractMediaIds(
                $document->draftSnapshot->content,
            );

            $response = $this->actingAs($admin)->get(
                route('admin.pages.edit', $key),
            );
            $response->assertOk();

            $response->assertInertia(function (Assert $page) use (
                $expectedMediaIds,
            ) {
                foreach ($expectedMediaIds as $mediaId) {
                    $page->has("mediaReferences.{$mediaId}.url");
                }
            });

            $this->actingAs($admin)
                ->from(route('admin.pages.edit', $key))
                ->put(route('admin.pages.draft.update', $key), [])
                ->assertSessionHasErrors(['concurrency_token', 'content']);
        }
    },
);
