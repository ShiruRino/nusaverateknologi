<?php

use App\Models\ContentDocument;
use App\Models\ContentSnapshot;
use App\Models\Media;
use Database\Seeders\CmsContentSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

test(
    'cms content seeder initializes fixed documents, snapshots, private media, and pivot links',
    function () {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);

        $this->seed(CmsContentSeeder::class);

        expect(
            ContentDocument::query()
                ->orderBy('key')
                ->pluck('type', 'key')
                ->all(),
        )
            ->toBe([
                'about' => 'page',
                'contact' => 'page',
                'home' => 'page',
                'site_settings' => 'global_settings',
            ])
            ->and(ContentSnapshot::query()->count())
            ->toBe(8)
            ->and(Media::query()->count())
            ->toBe(27);

        foreach (Media::query()->get() as $media) {
            expect($media->disk)
                ->toBe(CmsContentSeeder::MEDIA_DISK)
                ->and($media->size)
                ->toBeGreaterThan(0)
                ->and(
                    Storage::disk(CmsContentSeeder::MEDIA_DISK)->exists(
                        $media->path,
                    ),
                )
                ->toBeTrue();
        }

        $expectedMediaCounts = [
            ContentDocument::KEY_SITE_SETTINGS => 2,
            ContentDocument::KEY_HOME => 20,
            ContentDocument::KEY_ABOUT => 5,
            ContentDocument::KEY_CONTACT => 0,
        ];

        foreach (
            ContentDocument::query()
                ->with(['draftSnapshot.media', 'publishedSnapshot.media'])
                ->get() as $document
        ) {
            $draft = $document->draftSnapshot;
            $published = $document->publishedSnapshot;

            expect($draft)
                ->not->toBeNull()
                ->and($published)
                ->not->toBeNull()
                ->and($draft?->published_at)
                ->toBeNull()
                ->and($published?->published_at)
                ->not->toBeNull()
                ->and($draft?->updated_by)
                ->toBeNull()
                ->and($published?->updated_by)
                ->toBeNull()
                ->and($draft?->content['schema_version'] ?? null)
                ->toBe(1)
                ->and($published?->content['schema_version'] ?? null)
                ->toBe(1);

            foreach ([$draft, $published] as $snapshot) {
                $extractedIds = CmsContentSeeder::extractMediaIds(
                    $snapshot->content,
                );
                sort($extractedIds);

                $pivotIds = $snapshot->media
                    ->pluck('id')
                    ->sort()
                    ->values()
                    ->all();

                expect($extractedIds)
                    ->toHaveCount($expectedMediaCounts[$document->key])
                    ->and($pivotIds)
                    ->toBe($extractedIds);
            }
        }

        $homeSections = ContentDocument::query()
            ->where('key', ContentDocument::KEY_HOME)
            ->firstOrFail()->publishedSnapshot->content['sections'];

        expect(array_column($homeSections, 'type'))->toBe([
            'hero_carousel',
            'services',
            'work_process',
            'clients',
            'tech_stack',
            'portfolio_products',
            'advantages',
            'cta',
        ]);

        $clientsSection = collect($homeSections)->firstWhere('type', 'clients');
        expect($clientsSection['is_visible'])
            ->toBeFalse()
            ->and($clientsSection['data']['items'])
            ->toBe([]);

        foreach ($homeSections as $section) {
            expect(Str::isUuid($section['id']))->toBeTrue();
        }

        $siteSettings = ContentDocument::query()
            ->where('key', ContentDocument::KEY_SITE_SETTINGS)
            ->firstOrFail()->publishedSnapshot->content;

        expect($siteSettings['social_links'])->toHaveCount(4);

        foreach ($siteSettings['social_links'] as $socialLink) {
            expect(Str::isUuid($socialLink['id']))
                ->toBeTrue()
                ->and($socialLink['is_active'])
                ->toBeFalse();
        }
    },
);

test(
    'cms content seeder is idempotent and does not overwrite admin-edited content or media',
    function () {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);

        $this->seed(CmsContentSeeder::class);

        $initialPivotCount = DB::table('content_snapshot_media')->count();

        $home = ContentDocument::query()
            ->where('key', ContentDocument::KEY_HOME)
            ->firstOrFail();

        $draft = $home->draftSnapshot;
        $published = $home->publishedSnapshot;
        $originalPublishedAt = $published->published_at?->copy();

        $customDraftContent = $draft->content;
        $customDraftContent['seo']['title'] = 'Custom Draft Title';
        $draft->update(['content' => $customDraftContent]);

        $customPublishedContent = $published->content;
        $customPublishedContent['seo']['title'] = 'Custom Published Title';
        $published->update(['content' => $customPublishedContent]);

        $logo = Media::query()
            ->where('original_name', 'nusavera-header-v9.png')
            ->firstOrFail();
        $logo->update(['alt_text' => 'Custom Admin Alt Text']);

        $this->seed(CmsContentSeeder::class);

        expect(ContentDocument::query()->count())
            ->toBe(4)
            ->and(ContentSnapshot::query()->count())
            ->toBe(8)
            ->and(Media::query()->count())
            ->toBe(27)
            ->and(DB::table('content_snapshot_media')->count())
            ->toBe($initialPivotCount)
            ->and($draft->fresh()?->content['seo']['title'])
            ->toBe('Custom Draft Title')
            ->and($published->fresh()?->content['seo']['title'])
            ->toBe('Custom Published Title')
            ->and(
                $published
                    ->fresh()
                    ?->published_at?->equalTo($originalPublishedAt),
            )
            ->toBeTrue()
            ->and($logo->fresh()?->alt_text)
            ->toBe('Custom Admin Alt Text');
    },
);
