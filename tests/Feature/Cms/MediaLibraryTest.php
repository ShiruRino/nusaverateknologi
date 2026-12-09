<?php

use App\Models\ContentDocument;
use App\Models\ContentSnapshot;
use App\Models\Media;
use App\Models\User;
use App\Services\MediaService;
use App\Services\SvgSanitizer;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

function createValidPngUploadedFile(string $name = 'banner.png'): UploadedFile
{
    return UploadedFile::fake()->image($name, 64, 48);
}

function createValidWebpUploadedFile(string $name = 'photo.webp'): UploadedFile
{
    $image = imagecreatetruecolor(32, 32);
    $color = imagecolorallocate($image, 14, 180, 173);
    imagefill($image, 0, 0, $color);

    ob_start();
    imagewebp($image);
    $binary = ob_get_clean();
    imagedestroy($image);

    return UploadedFile::fake()->createWithContent($name, (string) $binary);
}

function createStoredMedia(array $attributes = []): Media
{
    $disk = $attributes['disk'] ?? Media::DISK_LOCAL;
    $path = $attributes['path'] ?? 'media/uploads/2026/12/'.fake()->uuid().'.png';
    $contents = $attributes['contents'] ?? 'fake-image-bytes';
    unset($attributes['contents']);

    Storage::disk($disk)->put($path, $contents);

    return Media::query()->create(array_merge([
        'disk' => $disk,
        'path' => $path,
        'original_name' => 'sample.png',
        'mime_type' => 'image/png',
        'size' => strlen($contents),
        'alt_text' => 'Sample image alt text',
    ], $attributes));
}

function attachMediaToSnapshot(Media $media, string $documentKey, string $state): ContentSnapshot
{
    $document = ContentDocument::query()->firstOrCreate(
        ['key' => $documentKey],
        ['type' => $documentKey === ContentDocument::KEY_SITE_SETTINGS ? ContentDocument::TYPE_GLOBAL_SETTINGS : ContentDocument::TYPE_PAGE],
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

test('guests cannot access or mutate admin media library routes', function () {
    Storage::fake('local');
    $media = createStoredMedia();

    $this->get(route('admin.media.index'))->assertRedirect(route('login'));
    $this->get(route('admin.media.picker'))->assertRedirect(route('login'));
    $this->getJson(route('admin.media.picker'))->assertUnauthorized();

    $this->post(route('admin.media.store'), [
        'file' => createValidPngUploadedFile(),
        'alt_text' => 'Unauthorized upload',
    ])->assertRedirect(route('login'));

    $this->patch(route('admin.media.update', $media), [
        'alt_text' => 'Updated by guest',
    ])->assertRedirect(route('login'));

    $this->delete(route('admin.media.destroy', $media))
        ->assertRedirect(route('login'));

    expect(Media::query()->count())->toBe(1);
});

test('unverified users are redirected to email verification for media mutations', function () {
    Storage::fake('local');
    $unverified = User::factory()->unverified()->create();
    $media = createStoredMedia();

    $this->actingAs($unverified)
        ->post(route('admin.media.store'), [
            'file' => createValidPngUploadedFile(),
            'alt_text' => 'Blocked upload',
        ])
        ->assertRedirect(route('verification.notice'));

    $this->actingAs($unverified)
        ->patch(route('admin.media.update', $media), ['alt_text' => 'Blocked edit'])
        ->assertRedirect(route('verification.notice'));

    $this->actingAs($unverified)
        ->delete(route('admin.media.destroy', $media))
        ->assertRedirect(route('verification.notice'));

    $this->actingAs($unverified)
        ->get(route('admin.media.picker'))
        ->assertRedirect(route('verification.notice'));
});

test('verified admin can browse, search, filter, and paginate media library without exposing storage paths', function () {
    Storage::fake('local');
    $admin = User::factory()->create();

    $publishedPng = createStoredMedia([
        'original_name' => 'hero-nusavera.png',
        'mime_type' => 'image/png',
        'alt_text' => 'Hero Banner Studio',
    ]);
    attachMediaToSnapshot($publishedPng, ContentDocument::KEY_HOME, ContentSnapshot::STATE_PUBLISHED);

    $draftSvg = createStoredMedia([
        'path' => 'media/uploads/2026/12/laravel-icon.svg',
        'original_name' => 'laravel-icon.svg',
        'mime_type' => 'image/svg+xml',
        'alt_text' => 'Laravel Vector Icon',
    ]);
    attachMediaToSnapshot($draftSvg, ContentDocument::KEY_ABOUT, ContentSnapshot::STATE_DRAFT);

    $unusedJpeg = createStoredMedia([
        'path' => 'media/uploads/2026/12/office-unused.jpg',
        'original_name' => 'office-unused.jpg',
        'mime_type' => 'image/jpeg',
        'alt_text' => 'Unused Office Photo',
    ]);

    $this->actingAs($admin)
        ->get(route('admin.media.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/media')
            ->where('stats.total', 3)
            ->where('stats.used', 2)
            ->where('stats.unused', 1)
            ->where('stats.published', 1)
            ->has('media.data', 3)
            ->has('media.data.0', fn (Assert $item) => $item
                ->where('id', $unusedJpeg->id)
                ->where('original_name', 'office-unused.jpg')
                ->where('url', '/media/'.$unusedJpeg->id)
                ->where('is_used', false)
                ->missing('path')
                ->missing('disk')
                ->etc(),
            ),
        );

    $this->actingAs($admin)
        ->get(route('admin.media.index', ['search' => 'Hero Banner']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('media.data', 1)
            ->where('media.data.0.id', $publishedPng->id)
            ->where('media.data.0.usages.0.document_key', 'home')
            ->where('media.data.0.usages.0.state', 'published'),
        );

    $this->actingAs($admin)
        ->get(route('admin.media.index', ['type' => 'svg']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('media.data', 1)
            ->where('media.data.0.id', $draftSvg->id),
        );

    $this->actingAs($admin)
        ->get(route('admin.media.index', ['usage' => 'draft_only']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('media.data', 1)
            ->where('media.data.0.id', $draftSvg->id)
            ->where('media.data.0.is_draft_only', true),
        );

    $this->actingAs($admin)
        ->get(route('admin.media.index', ['usage' => 'unused']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('media.data', 1)
            ->where('media.data.0.id', $unusedJpeg->id),
        );
});

test('media picker endpoint returns searchable paginated safe media items for verified admins', function () {
    Storage::fake('local');
    $admin = User::factory()->create();

    for ($i = 1; $i <= 14; $i++) {
        createStoredMedia([
            'original_name' => sprintf('asset-%02d.png', $i),
            'alt_text' => sprintf('Gallery Asset %02d', $i),
        ]);
    }

    $svg = createStoredMedia([
        'path' => 'media/uploads/2026/12/brand-mark.svg',
        'original_name' => 'brand-mark.svg',
        'mime_type' => 'image/svg+xml',
        'alt_text' => 'Nusavera Brand Mark',
    ]);

    $response = $this->actingAs($admin)->getJson(route('admin.media.picker'));

    $response->assertOk()
        ->assertJsonPath('meta.total', 15)
        ->assertJsonPath('meta.per_page', 12)
        ->assertJsonPath('meta.last_page', 2)
        ->assertJsonCount(12, 'data')
        ->assertJsonMissingPath('data.0.path')
        ->assertJsonMissingPath('data.0.disk');

    $this->actingAs($admin)
        ->getJson(route('admin.media.picker', ['search' => 'Brand Mark', 'type' => 'svg']))
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $svg->id)
        ->assertJsonPath('data.0.url', '/media/'.$svg->id);
});

test('verified admin can upload valid png, jpeg, webp, and safe svg files to private storage', function () {
    Storage::fake('local');
    $admin = User::factory()->create();

    $png = createValidPngUploadedFile('hero-banner.png');
    $jpeg = UploadedFile::fake()->image('studio-photo.jpg', 80, 60);
    $webp = createValidWebpUploadedFile('case-study.webp');
    $svg = UploadedFile::fake()->createWithContent(
        'safe-icon.svg',
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><!-- benign comment --><path d="M2 2h20v20H2z" fill="#0eb4ad"/></svg>',
    );

    $uploads = [
        [$png, 'Hero Banner Image', 'image/png', '.png'],
        [$jpeg, 'Studio Team Photo', 'image/jpeg', '.jpg'],
        [$webp, 'Case Study Thumbnail', 'image/webp', '.webp'],
        [$svg, 'Safe Vector Icon', 'image/svg+xml', '.svg'],
    ];

    foreach ($uploads as [$file, $alt, $expectedMime, $expectedExt]) {
        $this->actingAs($admin)
            ->post(route('admin.media.store'), [
                'file' => $file,
                'alt_text' => $alt,
            ])
            ->assertRedirect(route('admin.media.index'))
            ->assertSessionHasNoErrors();

        $record = Media::query()->where('alt_text', $alt)->first();
        expect($record)->not->toBeNull();
        expect($record->disk)->toBe(Media::DISK_LOCAL);
        expect($record->mime_type)->toBe($expectedMime);
        expect($record->path)->toStartWith('media/uploads/');
        expect($record->path)->toEndWith($expectedExt);
        expect($record->size)->toBeGreaterThan(0);

        Storage::disk('local')->assertExists($record->path);
    }

    $storedSvgRecord = Media::query()->where('mime_type', 'image/svg+xml')->firstOrFail();
    expect(Storage::disk('local')->get($storedSvgRecord->path))->not->toContain('benign comment');
});

test('all 19 seeded public tech svg assets pass strict SvgSanitizer validation', function () {
    $sanitizer = new SvgSanitizer;
    $svgFiles = glob(public_path('images/public/tech/*.svg')) ?: [];

    expect(count($svgFiles))->toBe(19);

    foreach ($svgFiles as $svgPath) {
        $raw = (string) file_get_contents($svgPath);
        $clean = $sanitizer->sanitize($raw);

        expect($clean)->toContain('<svg');
    }
});

test('upload rejects missing alt text, oversized files, spoofed types, and dangerous svg payloads', function (
    string $filename,
    string $contents,
    string $altText,
    string $errorField,
) {
    Storage::fake('local');
    $admin = User::factory()->create();

    $file = UploadedFile::fake()->createWithContent($filename, $contents);

    $this->actingAs($admin)
        ->from(route('admin.media.index'))
        ->post(route('admin.media.store'), [
            'file' => $file,
            'alt_text' => $altText,
        ])
        ->assertRedirect(route('admin.media.index'))
        ->assertSessionHasErrors($errorField);

    expect(Media::query()->count())->toBe(0);
    expect(Storage::disk('local')->allFiles())->toBe([]);
})->with([
    'missing alt text' => [
        'clean.svg',
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>',
        '   ',
        'alt_text',
    ],
    'disallowed php extension' => [
        'shell.php',
        '<?php echo "owned";',
        'Malicious script',
        'file',
    ],
    'spoofed png with php contents' => [
        'fake.png',
        '<?php system($_GET["cmd"]); ?>',
        'Spoofed image',
        'file',
    ],
    'oversized payload above 5mb' => [
        'huge.svg',
        '<svg xmlns="http://www.w3.org/2000/svg">'.str_repeat('a', (Media::MAX_UPLOAD_KB + 10) * 1024).'</svg>',
        'Too large',
        'file',
    ],
    'svg containing script tag' => [
        'xss.svg',
        '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><rect width="10" height="10"/></svg>',
        'XSS script SVG',
        'file',
    ],
    'svg containing foreignObject' => [
        'foreign.svg',
        '<svg xmlns="http://www.w3.org/2000/svg"><foreignObject><body xmlns="http://www.w3.org/1999/xhtml"><iframe src="https://evil.test"/></body></foreignObject></svg>',
        'Foreign object SVG',
        'file',
    ],
    'svg containing onload event handler' => [
        'event.svg',
        '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><circle cx="5" cy="5" r="4"/></svg>',
        'Event handler SVG',
        'file',
    ],
    'svg containing external use href' => [
        'external-use.svg',
        '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><use xlink:href="https://evil.test/sprite.svg#x"/></svg>',
        'External use SVG',
        'file',
    ],
    'svg containing javascript uri' => [
        'js-uri.svg',
        '<svg xmlns="http://www.w3.org/2000/svg"><image href="javascript:alert(1)"/></svg>',
        'JS URI SVG',
        'file',
    ],
    'svg containing doctype entity xxe' => [
        'xxe.svg',
        '<!DOCTYPE svg [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><svg xmlns="http://www.w3.org/2000/svg"><text>&xxe;</text></svg>',
        'XXE SVG',
        'file',
    ],
    'svg containing css import' => [
        'css-import.svg',
        '<svg xmlns="http://www.w3.org/2000/svg"><style>@import url(https://evil.test/a.css);</style><rect width="10" height="10"/></svg>',
        'CSS import SVG',
        'file',
    ],
]);

test('upload sanitizes traversal filenames and cleans up stored file if database write fails', function () {
    Storage::fake('local');
    $admin = User::factory()->create();

    $file = createValidPngUploadedFile('..\\..\\secret folder\\hero<>banner.png');

    $this->actingAs($admin)
        ->post(route('admin.media.store'), [
            'file' => $file,
            'alt_text' => 'Sanitized Filename Test',
        ])
        ->assertRedirect(route('admin.media.index'));

    $created = Media::query()->firstOrFail();
    expect($created->original_name)->not->toContain('..');
    expect($created->original_name)->not->toContain('/');
    expect($created->original_name)->not->toContain('\\');
    expect($created->path)->toStartWith('media/uploads/');

    // Simulate a database failure after file write to ensure no orphan file remains.
    Storage::fake('local');
    Media::creating(static function (): bool {
        throw new RuntimeException('Simulated DB insert error');
    });

    try {
        $service = app(MediaService::class);

        expect(fn () => $service->store(createValidPngUploadedFile('orphan-check.png'), 'Will fail'))
            ->toThrow(RuntimeException::class, 'Simulated DB insert error');

        expect(Storage::disk('local')->allFiles())->toBe([]);
    } finally {
        Media::flushEventListeners();
    }
});

test('verified admin can update alt text without modifying immutable file metadata or physical file', function () {
    Storage::fake('local');
    $admin = User::factory()->create();
    $media = createStoredMedia([
        'original_name' => 'immutable-logo.png',
        'alt_text' => 'Original Alt Text',
        'contents' => 'immutable-binary-content',
    ]);

    $this->actingAs($admin)
        ->from(route('admin.media.index'))
        ->patch(route('admin.media.update', $media), [
            'alt_text' => '  Updated Accessible Alt Text  ',
        ])
        ->assertRedirect(route('admin.media.index'))
        ->assertSessionHasNoErrors();

    $fresh = $media->fresh();
    expect($fresh->alt_text)->toBe('Updated Accessible Alt Text');
    expect($fresh->path)->toBe($media->path);
    expect($fresh->disk)->toBe($media->disk);
    expect($fresh->original_name)->toBe('immutable-logo.png');
    expect($fresh->size)->toBe($media->size);
    expect(Storage::disk('local')->get($fresh->path))->toBe('immutable-binary-content');

    $this->actingAs($admin)
        ->from(route('admin.media.index'))
        ->patch(route('admin.media.update', $media), ['alt_text' => '   '])
        ->assertSessionHasErrors('alt_text');
});

test('media referenced by published or draft snapshot cannot be deleted', function (string $state) {
    Storage::fake('local');
    $admin = User::factory()->create();
    $media = createStoredMedia();
    attachMediaToSnapshot($media, ContentDocument::KEY_HOME, $state);

    $this->actingAs($admin)
        ->from(route('admin.media.index'))
        ->delete(route('admin.media.destroy', $media))
        ->assertRedirect(route('admin.media.index'))
        ->assertSessionHasErrors('media');

    $this->actingAs($admin)
        ->deleteJson(route('admin.media.destroy', $media))
        ->assertStatus(409)
        ->assertJsonPath('usages.0.document_key', 'home')
        ->assertJsonPath('usages.0.state', $state);

    expect(Media::query()->whereKey($media->id)->exists())->toBeTrue();
    Storage::disk('local')->assertExists($media->path);
})->with([
    'published snapshot' => [ContentSnapshot::STATE_PUBLISHED],
    'draft snapshot' => [ContentSnapshot::STATE_DRAFT],
]);

test('unused media can be deleted and removes both database record and private file', function () {
    Storage::fake('local');
    $admin = User::factory()->create();
    $media = createStoredMedia();

    $this->actingAs($admin)
        ->from(route('admin.media.index'))
        ->delete(route('admin.media.destroy', $media))
        ->assertRedirect(route('admin.media.index'))
        ->assertSessionHasNoErrors();

    expect(Media::query()->whereKey($media->id)->exists())->toBeFalse();
    Storage::disk('local')->assertMissing($media->path);
});

test('deleting unused media handles missing physical file gracefully without corrupting state', function () {
    Storage::fake('local');
    $admin = User::factory()->create();
    $media = createStoredMedia();
    Storage::disk('local')->delete($media->path);

    $this->actingAs($admin)
        ->from(route('admin.media.index'))
        ->delete(route('admin.media.destroy', $media))
        ->assertRedirect(route('admin.media.index'))
        ->assertSessionHasNoErrors();

    expect(Media::query()->whereKey($media->id)->exists())->toBeFalse();
});

test('svg sanitizer rejects css escapes, css comment splits, foreign xml namespaces, and external url references', function (string $payload) {
    $sanitizer = new SvgSanitizer;

    expect(fn () => $sanitizer->sanitize($payload))
        ->toThrow(InvalidArgumentException::class);
})->with([
    'css hex escape url in style tag' => [
        '<svg xmlns="http://www.w3.org/2000/svg"><style>rect{fill:\75\72\6c(https://evil.test/x.svg#a);}</style><rect width="10" height="10"/></svg>',
    ],
    'css partial hex escape url with whitespace' => [
        '<svg xmlns="http://www.w3.org/2000/svg"><style>rect{fill:u\72 l(https://evil.test/x.svg#a);}</style><rect width="10" height="10"/></svg>',
    ],
    'css hex escape @import directive' => [
        '<svg xmlns="http://www.w3.org/2000/svg"><style>@\69 mport "https://evil.test/a.css";</style><rect width="10" height="10"/></svg>',
    ],
    'css comment split inside url function' => [
        '<svg xmlns="http://www.w3.org/2000/svg"><style>rect{fill:u/**/rl(https://evil.test/x.svg#a);}</style><rect width="10" height="10"/></svg>',
    ],
    'css comment split inside @import' => [
        '<svg xmlns="http://www.w3.org/2000/svg"><style>@im/**/port "https://evil.test/a.css";</style><rect width="10" height="10"/></svg>',
    ],
    'css unclosed comment' => [
        '<svg xmlns="http://www.w3.org/2000/svg"><style>/* unclosed</style><rect width="10" height="10"/></svg>',
    ],
    'css cdata with escaped external url' => [
        '<svg xmlns="http://www.w3.org/2000/svg"><style><![CDATA[rect{fill:\75rl(//evil.test/leak.png);}]]></style><rect width="10" height="10"/></svg>',
    ],
    'css image-set external url without url()' => [
        '<svg xmlns="http://www.w3.org/2000/svg"><style>rect{background-image:image-set("https://evil.test/a.png" 1x);}</style><rect width="10" height="10"/></svg>',
    ],
    'css src() function' => [
        '<svg xmlns="http://www.w3.org/2000/svg"><style>rect{background:src("https://evil.test/a.png");}</style><rect width="10" height="10"/></svg>',
    ],
    'css protocol-relative url' => [
        '<svg xmlns="http://www.w3.org/2000/svg"><style>rect{fill:url(//evil.test/a.svg#g);}</style><rect width="10" height="10"/></svg>',
    ],
    'css unclosed url call after valid fragment' => [
        '<svg xmlns="http://www.w3.org/2000/svg"><style>rect{fill:url(#safe) url(https://evil.test/a</style><rect width="10" height="10"/></svg>',
    ],
    'inline style attribute with css hex escape' => [
        '<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10" style="fill:\75rl(https://evil.test/x.svg#g)"/></svg>',
    ],
    'presentation attribute with escaped external url' => [
        '<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10" fill="u\72l(https://evil.test/x.svg#g)"/></svg>',
    ],
    'foreign xhtml namespace child element with allowed local name' => [
        '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xhtml="http://www.w3.org/1999/xhtml"><xhtml:style>body{background:red}</xhtml:style></svg>',
    ],
    'default namespace override to xhtml on child element' => [
        '<svg xmlns="http://www.w3.org/2000/svg"><title xmlns="http://www.w3.org/1999/xhtml">spoofed</title></svg>',
    ],
    'unused foreign xml namespace declaration' => [
        '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xi="http://www.w3.org/2001/XInclude"><rect width="10" height="10"/></svg>',
    ],
    'disallowed xml:base attribute' => [
        '<svg xmlns="http://www.w3.org/2000/svg" xml:base="https://evil.test/"><rect width="10" height="10"/></svg>',
    ],
    'disallowed xlink:actuate attribute' => [
        '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><use xlink:href="#g" xlink:actuate="onLoad"/></svg>',
    ],
]);

test('svg sanitizer still allows safe local fragment styles and standard xml attributes', function () {
    $sanitizer = new SvgSanitizer;
    $safeSvg = '<svg xmlns="http://www.w3.org/2000/svg" xml:space="preserve" viewBox="0 0 24 24"><defs><linearGradient id="brand-grad"><stop offset="0%" stop-color="#0eb4ad"/></linearGradient></defs><style>/* benign */ .accent { fill: url(#brand-grad); }</style><rect class="accent" width="24" height="24"/></svg>';

    $clean = $sanitizer->sanitize($safeSvg);

    expect($clean)->toContain('<svg');
    expect($clean)->toContain('url(#brand-grad)');
});

test('physical file deletion failure after database commit logs orphan context and keeps deleted media inaccessible', function (bool $throwException) {
    $admin = User::factory()->create();
    $path = 'media/uploads/2026/12/'.fake()->uuid().'.png';

    $media = Media::query()->create([
        'disk' => Media::DISK_LOCAL,
        'path' => $path,
        'original_name' => 'orphan-after-delete.png',
        'mime_type' => 'image/png',
        'size' => 128,
        'alt_text' => 'Orphan Delete Test',
    ]);

    $mockDisk = Mockery::mock(Filesystem::class);
    $mockDisk->shouldReceive('exists')->once()->with($path)->andReturn(true);

    if ($throwException) {
        $mockDisk->shouldReceive('delete')->once()->with($path)->andThrow(new RuntimeException('Disk I/O permission denied'));
    } else {
        $mockDisk->shouldReceive('delete')->once()->with($path)->andReturn(false);
    }

    Storage::shouldReceive('disk')->once()->with(Media::DISK_LOCAL)->andReturn($mockDisk);

    Log::shouldReceive('error')
        ->once()
        ->withArgs(function (string $message, array $context) use ($media, $path, $throwException): bool {
            expect($message)->toContain('orphan file');
            expect($context['operation'] ?? null)->toBe('post_delete_commit');
            expect($context['media_id'] ?? null)->toBe($media->id);
            expect($context['disk'] ?? null)->toBe(Media::DISK_LOCAL);
            expect($context['path'] ?? null)->toBe($path);
            expect($context['orphan_file'] ?? null)->toBeTrue();
            expect($context['reason'] ?? null)->toBe($throwException ? 'exception' : 'delete_returned_false');

            return true;
        });

    app(MediaService::class)->delete($media);

    expect(Media::query()->whereKey($media->id)->exists())->toBeFalse();

    // Even if the physical file remains on private storage, no route can serve it once DB record is gone.
    $this->get('/media/'.$media->id)->assertNotFound();
    $this->actingAs($admin)->get('/media/'.$media->id)->assertNotFound();
})->with([
    'storage delete returns false' => [false],
    'storage delete throws exception' => [true],
]);

test('physical file cleanup failure during upload rollback logs orphan context without masking original db error', function () {
    $capturedPath = null;

    $mockDisk = Mockery::mock(Filesystem::class);
    $mockDisk->shouldReceive('put')
        ->once()
        ->withArgs(function (string $path, string $contents) use (&$capturedPath): bool {
            $capturedPath = $path;

            return str_starts_with($path, 'media/uploads/') && $contents !== '';
        })
        ->andReturn(true);
    $mockDisk->shouldReceive('exists')
        ->once()
        ->withArgs(static function (string $path) use (&$capturedPath): bool {
            return $path === $capturedPath;
        })
        ->andReturn(true);
    $mockDisk->shouldReceive('delete')
        ->once()
        ->withArgs(static function (string $path) use (&$capturedPath): bool {
            return $path === $capturedPath;
        })
        ->andReturn(false);

    Storage::shouldReceive('disk')->twice()->with(Media::DISK_LOCAL)->andReturn($mockDisk);

    Log::shouldReceive('error')
        ->once()
        ->withArgs(static function (string $message, array $context) use (&$capturedPath): bool {
            expect($message)->toContain('orphan file');
            expect($context['operation'] ?? null)->toBe('upload_rollback');
            expect($context['disk'] ?? null)->toBe(Media::DISK_LOCAL);
            expect($context['path'] ?? null)->toBe($capturedPath);
            expect($context['orphan_file'] ?? null)->toBeTrue();
            expect($context['reason'] ?? null)->toBe('delete_returned_false');
            expect($context['trigger_error'] ?? null)->toBe('Simulated DB insert failure');

            return true;
        });

    Media::creating(static function (): bool {
        throw new RuntimeException('Simulated DB insert failure');
    });

    try {
        expect(fn () => app(MediaService::class)->store(
            createValidPngUploadedFile('rollback-orphan.png'),
            'Upload Rollback Orphan Test',
        ))->toThrow(RuntimeException::class, 'Simulated DB insert failure');

        expect(Media::query()->count())->toBe(0);
    } finally {
        Media::flushEventListeners();
    }
});
