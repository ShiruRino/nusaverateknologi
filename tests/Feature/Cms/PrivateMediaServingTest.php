<?php

use App\Models\ContentDocument;
use App\Models\ContentSnapshot;
use App\Models\Media;
use App\Models\User;
use Illuminate\Support\Facades\Storage;

function seedMediaForDelivery(array $attributes = []): Media
{
    $disk = $attributes['disk'] ?? Media::DISK_LOCAL;
    $path =
        $attributes['path'] ??
        'media/uploads/2026/12/'.fake()->uuid().'.png';
    $contents = array_key_exists('contents', $attributes)
        ? $attributes['contents']
        : 'binary-png-content';
    unset($attributes['contents']);

    if ($contents !== null) {
        Storage::disk($disk)->put($path, $contents);
    }

    return Media::query()->create(
        array_merge(
            [
                'disk' => $disk,
                'path' => $path,
                'original_name' => 'delivery-asset.png',
                'mime_type' => 'image/png',
                'size' => is_string($contents) ? strlen($contents) : 100,
                'alt_text' => 'Delivery Asset',
            ],
            $attributes,
        ),
    );
}

function linkMediaToState(
    Media $media,
    string $documentKey,
    string $state,
): ContentSnapshot {
    $document = ContentDocument::query()->firstOrCreate(
        ['key' => $documentKey],
        ['type' => ContentDocument::TYPE_PAGE],
    );

    $snapshot = ContentSnapshot::query()->firstOrCreate(
        ['document_id' => $document->id, 'state' => $state],
        [
            'content' => ['schema_version' => 1],
            'published_at' => $state === ContentSnapshot::STATE_PUBLISHED ? now() : null,
        ],
    );

    $snapshot->media()->syncWithoutDetaching([$media->id]);

    return $snapshot;
}

test(
    'published media is accessible to guests with safe headers and revalidating cache policy',
    function () {
        Storage::fake('local');
        $media = seedMediaForDelivery([
            'original_name' => 'public-hero.png',
            'contents' => 'public-hero-bytes',
        ]);
        linkMediaToState(
            $media,
            ContentDocument::KEY_HOME,
            ContentSnapshot::STATE_PUBLISHED,
        );

        $response = $this->get(route('media.show', $media));

        $response->assertOk();
        $response->assertHeader('Content-Type', 'image/png');
        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        expect((string) $response->headers->get('Vary'))->toContain('Cookie');

        $cacheControl = (string) $response->headers->get('Cache-Control');
        expect($cacheControl)->toContain('private');
        expect($cacheControl)->toContain('no-cache');
        expect($cacheControl)->toContain('must-revalidate');
        expect($cacheControl)->not->toContain('public');

        $etag = $response->headers->get('ETag');
        expect($etag)->not->toBeNull();
        expect($response->streamedContent())->toBe('public-hero-bytes');

        $this->withHeaders(['If-None-Match' => (string) $etag])
            ->get(route('media.show', $media))
            ->assertStatus(304);
    },
);

test(
    'unpublished media loses public access immediately even when conditional etag is replayed',
    function () {
        Storage::fake('local');
        $media = seedMediaForDelivery(['contents' => 'soon-unpublished-bytes']);
        $publishedSnapshot = linkMediaToState(
            $media,
            ContentDocument::KEY_HOME,
            ContentSnapshot::STATE_PUBLISHED,
        );

        $firstResponse = $this->get(route('media.show', $media));
        $firstResponse->assertOk();
        $etag = (string) $firstResponse->headers->get('ETag');

        // Remove the media from the published snapshot (e.g., replaced in next publish).
        $publishedSnapshot->media()->detach($media->id);

        $this->withHeaders(['If-None-Match' => $etag])
            ->get(route('media.show', $media))
            ->assertNotFound();
    },
);

test(
    'draft-only and unused media are blocked for guests and unverified users',
    function () {
        Storage::fake('local');
        $unverified = User::factory()->unverified()->create();

        $draftOnly = seedMediaForDelivery([
            'original_name' => 'draft-only.png',
        ]);
        linkMediaToState(
            $draftOnly,
            ContentDocument::KEY_ABOUT,
            ContentSnapshot::STATE_DRAFT,
        );

        $unused = seedMediaForDelivery(['original_name' => 'unused.png']);

        $this->get(route('media.show', $draftOnly))->assertNotFound();
        $this->get(route('media.show', $unused))->assertNotFound();

        $this->actingAs($unverified)
            ->get(route('media.show', $draftOnly))
            ->assertNotFound();
        $this->actingAs($unverified)
            ->get(route('media.show', $unused))
            ->assertNotFound();
    },
);

test(
    'verified admin can access draft-only and unused private media with strict no-store caching',
    function () {
        Storage::fake('local');
        $admin = User::factory()->create();

        $draftOnly = seedMediaForDelivery([
            'original_name' => 'draft-preview.png',
            'contents' => 'draft-preview-bytes',
        ]);
        linkMediaToState(
            $draftOnly,
            ContentDocument::KEY_ABOUT,
            ContentSnapshot::STATE_DRAFT,
        );

        $unused = seedMediaForDelivery([
            'original_name' => 'library-upload.png',
            'contents' => 'library-upload-bytes',
        ]);

        foreach (
            [
                [$draftOnly, 'draft-preview-bytes'],
                [$unused, 'library-upload-bytes'],
            ] as [$media, $expectedBytes]
        ) {
            $response = $this->actingAs($admin)->get(
                route('media.show', $media),
            );

            $response->assertOk();
            $response->assertHeader('X-Content-Type-Options', 'nosniff');
            $response->assertHeader('Pragma', 'no-cache');
            $response->assertHeaderMissing('ETag');

            $cacheControl = (string) $response->headers->get('Cache-Control');
            expect($cacheControl)->toContain('private');
            expect($cacheControl)->toContain('no-store');
            expect($cacheControl)->not->toContain('public');
            expect($response->streamedContent())->toBe($expectedBytes);
        }
    },
);

test(
    'svg media responses include restrictive sandbox content security policy',
    function () {
        Storage::fake('local');
        $svg = seedMediaForDelivery([
            'path' => 'media/uploads/2026/12/icon.svg',
            'original_name' => 'icon.svg',
            'mime_type' => 'image/svg+xml',
            'contents' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>',
        ]);
        linkMediaToState(
            $svg,
            ContentDocument::KEY_HOME,
            ContentSnapshot::STATE_PUBLISHED,
        );

        $response = $this->get(route('media.show', $svg));

        $response->assertOk();
        $response->assertHeader('Content-Type', 'image/svg+xml');
        $response->assertHeader('X-Content-Type-Options', 'nosniff');

        $csp = (string) $response->headers->get('Content-Security-Policy');
        expect($csp)->toContain("default-src 'none'");
        expect($csp)->toContain('sandbox');
    },
);

test(
    'missing physical file, traversal paths, and non-numeric media routes return clean 404 without leaking paths',
    function () {
        Storage::fake('local');
        $admin = User::factory()->create();

        $missingFileMedia = seedMediaForDelivery([
            'path' => 'media/uploads/2026/12/missing-secret-name.png',
            'contents' => null,
        ]);
        linkMediaToState(
            $missingFileMedia,
            ContentDocument::KEY_HOME,
            ContentSnapshot::STATE_PUBLISHED,
        );

        $traversalRecord = Media::query()->create([
            'disk' => Media::DISK_LOCAL,
            'path' => '../.env',
            'original_name' => 'env.png',
            'mime_type' => 'image/png',
            'size' => 10,
            'alt_text' => 'Corrupted path',
        ]);

        $guestMissing = $this->get(route('media.show', $missingFileMedia));
        $guestMissing->assertNotFound();
        expect($guestMissing->getContent())->not->toContain(
            'missing-secret-name.png',
        );
        expect($guestMissing->getContent())->not->toContain(
            'storage/app/private',
        );

        $this->actingAs($admin)
            ->get(route('media.show', $missingFileMedia))
            ->assertNotFound();
        $this->actingAs($admin)
            ->get(route('media.show', $traversalRecord))
            ->assertNotFound();

        $this->get('/media/..%2F.env')->assertNotFound();
        $this->get('/media/non-numeric')->assertNotFound();
    },
);
