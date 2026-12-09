<?php

use App\Models\ContactInquiry;
use App\Models\ContentDocument;
use App\Models\ContentSnapshot;
use App\Models\Media;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

test(
    'testing database runs on isolated sqlite in-memory with foreign keys enabled',
    function () {
        expect(DB::connection()->getDriverName())
            ->toBe('sqlite')
            ->and(config('database.connections.sqlite.database'))
            ->toBe(':memory:');

        $foreignKeys = DB::selectOne('PRAGMA foreign_keys');

        expect((int) ($foreignKeys->foreign_keys ?? 0))->toBe(1);
    },
);

test(
    'cms models map to expected tables and pivot table has exact schema without id or timestamps',
    function () {
        expect(new ContentDocument()->getTable())
            ->toBe('content_documents')
            ->and(new ContentSnapshot()->getTable())
            ->toBe('content_snapshots')
            ->and(new Media()->getTable())
            ->toBe('media')
            ->and(new ContactInquiry()->getTable())
            ->toBe('contact_inquiries');

        $pivotColumns = Schema::getColumnListing('content_snapshot_media');
        sort($pivotColumns);

        expect($pivotColumns)->toBe(['media_id', 'snapshot_id']);
    },
);

test(
    'cms model casts and contact inquiry default status work on persisted records',
    function () {
        $document = ContentDocument::query()->create([
            'key' => ContentDocument::KEY_HOME,
            'type' => ContentDocument::TYPE_PAGE,
        ]);

        $publishedAt = CarbonImmutable::parse('2026-12-08 10:15:00');

        $snapshot = ContentSnapshot::query()->create([
            'document_id' => $document->id,
            'state' => ContentSnapshot::STATE_PUBLISHED,
            'content' => ['schema_version' => 1, 'sections' => []],
            'published_at' => $publishedAt,
        ]);

        $snapshot->refresh();

        expect($snapshot->content)
            ->toBe(['schema_version' => 1, 'sections' => []])
            ->and($snapshot->published_at)
            ->toBeInstanceOf(CarbonImmutable::class)
            ->and($snapshot->published_at?->equalTo($publishedAt))
            ->toBeTrue();

        $media = Media::query()->create([
            'disk' => 'local',
            'path' => 'media/test/banner.png',
            'original_name' => 'banner.png',
            'mime_type' => 'image/png',
            'size' => '2048',
            'alt_text' => 'Banner',
        ]);

        $media->refresh();

        expect($media->size)->toBeInt()->toBe(2048);

        $unsavedInquiry = new ContactInquiry([
            'name' => 'Budi Santoso',
            'email' => 'budi@example.test',
            'message' => 'Need a web dashboard.',
        ]);

        expect($unsavedInquiry->status)->toBe(ContactInquiry::STATUS_NEW);

        $unsavedInquiry->save();
        $unsavedInquiry->refresh();

        expect($unsavedInquiry->status)->toBe('new');
    },
);

test(
    'content snapshot updated_by mass assignment and user relationship work correctly and allow null',
    function () {
        $user = User::factory()->create();
        $document = ContentDocument::query()->create([
            'key' => ContentDocument::KEY_ABOUT,
            'type' => ContentDocument::TYPE_PAGE,
        ]);

        $unsaved = new ContentSnapshot([
            'document_id' => $document->id,
            'state' => ContentSnapshot::STATE_DRAFT,
            'updated_by' => $user->id,
        ]);

        expect($unsaved->updated_by)
            ->toBe($user->id)
            ->and($unsaved->updater()->getBindings())
            ->toBe([$user->id]);

        $draft = ContentSnapshot::query()->create([
            'document_id' => $document->id,
            'state' => ContentSnapshot::STATE_DRAFT,
            'content' => ['schema_version' => 1],
            'updated_by' => $user->id,
        ]);

        $published = ContentSnapshot::query()->create([
            'document_id' => $document->id,
            'state' => ContentSnapshot::STATE_PUBLISHED,
            'content' => ['schema_version' => 1],
            'updated_by' => null,
            'published_at' => now(),
        ]);

        expect($draft->fresh()?->updater?->is($user))
            ->toBeTrue()
            ->and($published->fresh()?->updated_by)
            ->toBeNull()
            ->and($published->fresh()?->updater)
            ->toBeNull()
            ->and($user->updatedSnapshots()->pluck('id')->all())
            ->toBe([$draft->id]);
    },
);

test(
    'document resolves snapshots, draftSnapshot, and publishedSnapshot relationships',
    function () {
        $document = ContentDocument::query()->create([
            'key' => ContentDocument::KEY_CONTACT,
            'type' => ContentDocument::TYPE_PAGE,
        ]);

        $draft = ContentSnapshot::query()->create([
            'document_id' => $document->id,
            'state' => ContentSnapshot::STATE_DRAFT,
            'content' => ['schema_version' => 1, 'label' => 'draft'],
        ]);

        $published = ContentSnapshot::query()->create([
            'document_id' => $document->id,
            'state' => ContentSnapshot::STATE_PUBLISHED,
            'content' => ['schema_version' => 1, 'label' => 'published'],
            'published_at' => now(),
        ]);

        $document->refresh();

        expect($document->snapshots)
            ->toHaveCount(2)
            ->and($document->draftSnapshot?->is($draft))
            ->toBeTrue()
            ->and($document->publishedSnapshot?->is($published))
            ->toBeTrue()
            ->and($draft->document->is($document))
            ->toBeTrue()
            ->and($published->document->is($document))
            ->toBeTrue();
    },
);

test(
    'snapshot state is restricted to draft and published business rule values',
    function () {
        $document = ContentDocument::query()->create([
            'key' => ContentDocument::KEY_SITE_SETTINGS,
            'type' => ContentDocument::TYPE_GLOBAL_SETTINGS,
        ]);

        expect(
            fn () => ContentSnapshot::query()->create([
                'document_id' => $document->id,
                'state' => 'archived',
                'content' => ['schema_version' => 1],
            ]),
        )->toThrow(InvalidArgumentException::class);

        $draft = ContentSnapshot::query()->create([
            'document_id' => $document->id,
            'state' => ContentSnapshot::STATE_DRAFT,
            'content' => ['schema_version' => 1],
        ]);

        expect(fn () => $draft->update(['state' => 'preview']))->toThrow(
            InvalidArgumentException::class,
        );

        expect($draft->fresh()?->state)->toBe(ContentSnapshot::STATE_DRAFT);
    },
);

test(
    'snapshot and media many-to-many relationship syncs through content_snapshot_media pivot',
    function () {
        $document = ContentDocument::query()->create([
            'key' => ContentDocument::KEY_HOME,
            'type' => ContentDocument::TYPE_PAGE,
        ]);

        $snapshot = ContentSnapshot::query()->create([
            'document_id' => $document->id,
            'state' => ContentSnapshot::STATE_DRAFT,
            'content' => ['schema_version' => 1],
        ]);

        $mediaOne = Media::query()->create([
            'disk' => 'local',
            'path' => 'media/test/one.png',
            'original_name' => 'one.png',
            'mime_type' => 'image/png',
            'size' => 1024,
            'alt_text' => 'One',
        ]);

        $mediaTwo = Media::query()->create([
            'disk' => 'local',
            'path' => 'media/test/two.png',
            'original_name' => 'two.png',
            'mime_type' => 'image/png',
            'size' => 2048,
            'alt_text' => 'Two',
        ]);

        $snapshot->media()->sync([$mediaOne->id, $mediaTwo->id]);

        expect($snapshot->media()->pluck('media.id')->sort()->values()->all())
            ->toBe([$mediaOne->id, $mediaTwo->id])
            ->and($mediaOne->snapshots()->pluck('content_snapshots.id')->all())
            ->toBe([$snapshot->id]);
    },
);

test(
    'database enforces unique constraints and composite primary key on pivot table',
    function () {
        $document = ContentDocument::query()->create([
            'key' => ContentDocument::KEY_HOME,
            'type' => ContentDocument::TYPE_PAGE,
        ]);

        expect(
            fn () => ContentDocument::query()->create([
                'key' => ContentDocument::KEY_HOME,
                'type' => ContentDocument::TYPE_PAGE,
            ]),
        )->toThrow(QueryException::class);

        $snapshot = ContentSnapshot::query()->create([
            'document_id' => $document->id,
            'state' => ContentSnapshot::STATE_DRAFT,
            'content' => ['schema_version' => 1],
        ]);

        expect(
            fn () => ContentSnapshot::query()->create([
                'document_id' => $document->id,
                'state' => ContentSnapshot::STATE_DRAFT,
                'content' => ['schema_version' => 1],
            ]),
        )->toThrow(QueryException::class);

        $media = Media::query()->create([
            'disk' => 'local',
            'path' => 'media/test/dup.png',
            'original_name' => 'dup.png',
            'mime_type' => 'image/png',
            'size' => 512,
            'alt_text' => 'Dup',
        ]);

        expect(
            fn () => Media::query()->create([
                'disk' => 'local',
                'path' => 'media/test/dup.png',
                'original_name' => 'dup-2.png',
                'mime_type' => 'image/png',
                'size' => 512,
                'alt_text' => 'Dup 2',
            ]),
        )->toThrow(QueryException::class);

        DB::table('content_snapshot_media')->insert([
            'snapshot_id' => $snapshot->id,
            'media_id' => $media->id,
        ]);

        expect(
            fn () => DB::table('content_snapshot_media')->insert([
                'snapshot_id' => $snapshot->id,
                'media_id' => $media->id,
            ]),
        )->toThrow(QueryException::class);
    },
);

test(
    'database enforces cascade, restrict, and set null referential actions',
    function () {
        $user = User::factory()->create();

        $document = ContentDocument::query()->create([
            'key' => ContentDocument::KEY_ABOUT,
            'type' => ContentDocument::TYPE_PAGE,
        ]);

        $snapshot = ContentSnapshot::query()->create([
            'document_id' => $document->id,
            'state' => ContentSnapshot::STATE_PUBLISHED,
            'content' => ['schema_version' => 1],
            'updated_by' => $user->id,
            'published_at' => now(),
        ]);

        $media = Media::query()->create([
            'disk' => 'local',
            'path' => 'media/test/protected.png',
            'original_name' => 'protected.png',
            'mime_type' => 'image/png',
            'size' => 4096,
            'alt_text' => 'Protected',
        ]);

        $snapshot->media()->attach($media->id);

        // RESTRICT: document with existing snapshot cannot be deleted.
        expect(fn () => $document->delete())->toThrow(QueryException::class);

        // RESTRICT: media referenced by a snapshot cannot be deleted.
        expect(fn () => $media->delete())->toThrow(QueryException::class);

        // SET NULL: deleting updater nulls updated_by while preserving the snapshot.
        $user->delete();
        $snapshot->refresh();
        expect($snapshot->updated_by)->toBeNull();

        // CASCADE: deleting snapshot removes pivot rows and frees media for deletion.
        $snapshot->delete();
        expect(DB::table('content_snapshot_media')->count())->toBe(0);

        $media->delete();
        expect(Media::query()->whereKey($media->id)->exists())->toBeFalse();
    },
);
