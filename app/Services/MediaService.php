<?php

namespace App\Services;

use App\Exceptions\MediaInUseException;
use App\Models\ContentSnapshot;
use App\Models\Media;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;
use RuntimeException;
use Throwable;

class MediaService
{
    /**
     * @var array<string, array{mime: string, extension: string, image_type: int, extensions: list<string>}>
     */
    private const array RASTER_MAP = [
        'image/png' => [
            'mime' => 'image/png',
            'extension' => 'png',
            'image_type' => IMAGETYPE_PNG,
            'extensions' => ['png'],
        ],
        'image/jpeg' => [
            'mime' => 'image/jpeg',
            'extension' => 'jpg',
            'image_type' => IMAGETYPE_JPEG,
            'extensions' => ['jpg', 'jpeg'],
        ],
        'image/webp' => [
            'mime' => 'image/webp',
            'extension' => 'webp',
            'image_type' => IMAGETYPE_WEBP,
            'extensions' => ['webp'],
        ],
    ];

    /**
     * @var list<string>
     */
    private const array SVG_FINFO_MIMES = [
        'image/svg+xml',
        'image/svg',
        'text/xml',
        'application/xml',
        'text/plain',
    ];

    public function __construct(private readonly SvgSanitizer $svgSanitizer) {}

    /**
     * Validate, sanitize, store on private disk, and persist a new immutable Media asset.
     *
     * @throws ValidationException
     */
    public function store(UploadedFile $file, string $altText): Media
    {
        if (! $file->isValid()) {
            throw ValidationException::withMessages([
                'file' => __('The uploaded file could not be processed.'),
            ]);
        }

        $realPath = $file->getRealPath();

        if (! is_string($realPath) || ! is_file($realPath)) {
            throw ValidationException::withMessages([
                'file' => __('The uploaded file could not be processed.'),
            ]);
        }

        $clientExtension = strtolower($file->getClientOriginalExtension());
        $detectedMime = strtolower((string) $file->getMimeType());

        $prepared = $this->prepareValidatedPayload(
            $realPath,
            $clientExtension,
            $detectedMime,
        );
        $diskName = Media::DISK_LOCAL;
        $storagePath = sprintf(
            'media/uploads/%s/%s/%s.%s',
            now()->format('Y'),
            now()->format('m'),
            Str::uuid()->toString(),
            $prepared['extension'],
        );

        $disk = Storage::disk($diskName);
        $written = $disk->put($storagePath, $prepared['contents']);

        if ($written !== true) {
            throw new RuntimeException(
                'Failed to store media file on private storage.',
            );
        }

        try {
            return DB::transaction(static function () use (
                $diskName,
                $storagePath,
                $file,
                $prepared,
                $altText,
            ): Media {
                return Media::query()->create([
                    'disk' => $diskName,
                    'path' => $storagePath,
                    'original_name' => self::sanitizeOriginalName(
                        $file->getClientOriginalName(),
                        $prepared['extension'],
                    ),
                    'mime_type' => $prepared['mime'],
                    'size' => strlen($prepared['contents']),
                    'alt_text' => trim($altText),
                ]);
            });
        } catch (Throwable $exception) {
            $this->deletePhysicalFileSafely(
                $diskName,
                $storagePath,
                'upload_rollback',
                null,
                $exception->getMessage(),
            );

            throw $exception;
        }
    }

    /**
     * Delete an unreferenced Media asset atomically while preventing race conditions with snapshots.
     *
     * @throws MediaInUseException
     */
    public function delete(Media $media): void
    {
        try {
            $fileTarget = DB::transaction(static function () use (
                $media,
            ): ?array {
                $locked = Media::query()
                    ->whereKey($media->id)
                    ->lockForUpdate()
                    ->first();

                if ($locked === null) {
                    return null;
                }

                /** @var list<array{document_key: string, state: string}> $usages */
                $usages = $locked
                    ->snapshots()
                    ->with('document:id,key')
                    ->get([
                        'content_snapshots.id',
                        'content_snapshots.document_id',
                        'content_snapshots.state',
                    ])
                    ->map(
                        static fn (ContentSnapshot $snapshot): array => [
                            'document_key' => $snapshot->document !== null
                                    ? $snapshot->document->key
                                    : 'unknown',
                            'state' => $snapshot->state,
                        ],
                    )
                    ->values()
                    ->all();

                if ($usages !== []) {
                    throw new MediaInUseException($usages);
                }

                $target = [
                    'id' => $locked->id,
                    'disk' => $locked->disk,
                    'path' => $locked->path,
                ];

                $locked->delete();

                return $target;
            });
        } catch (Throwable $exception) {
            if ($exception instanceof QueryException) {
                throw new MediaInUseException([], previous: $exception);
            }

            throw $exception;
        }

        if ($fileTarget !== null) {
            $this->deletePhysicalFileSafely(
                $fileTarget['disk'],
                $fileTarget['path'],
                'post_delete_commit',
                $fileTarget['id'],
            );
        }
    }

    public static function isSafeRelativePath(string $path): bool
    {
        if (
            $path === '' ||
            str_contains($path, "\0") ||
            str_contains($path, '\\')
        ) {
            return false;
        }

        if (
            str_starts_with($path, '/') ||
            preg_match('/^[A-Za-z]:/', $path) === 1
        ) {
            return false;
        }

        $segments = explode('/', $path);

        foreach ($segments as $segment) {
            if ($segment === '' || $segment === '.' || $segment === '..') {
                return false;
            }
        }

        return true;
    }

    public static function sanitizeOriginalName(
        string $originalName,
        string $fallbackExtension,
    ): string {
        $baseName = basename(str_replace('\\', '/', $originalName));
        $cleaned = preg_replace("/[^\pL\pN._ -]+/u", '-', $baseName) ?? '';
        $cleaned = trim((string) preg_replace("/\s+/", ' ', $cleaned), ' .-');

        if ($cleaned === '' || $cleaned === '.' || $cleaned === '..') {
            return sprintf('media.%s', $fallbackExtension);
        }

        return Str::limit($cleaned, 200, '');
    }

    /**
     * @return array{mime: string, extension: string, contents: string}
     *
     * @throws ValidationException
     */
    private function prepareValidatedPayload(
        string $realPath,
        string $clientExtension,
        string $detectedMime,
    ): array {
        if (! in_array($clientExtension, Media::ALLOWED_EXTENSIONS, true)) {
            throw ValidationException::withMessages([
                'file' => __(
                    'The uploaded file is not a valid PNG, JPEG, WebP, or SVG image.',
                ),
            ]);
        }

        $rawContents = file_get_contents($realPath);

        if (! is_string($rawContents) || $rawContents === '') {
            throw ValidationException::withMessages([
                'file' => __('The uploaded file could not be processed.'),
            ]);
        }

        if (strlen($rawContents) > Media::MAX_UPLOAD_KB * 1024) {
            throw ValidationException::withMessages([
                'file' => __('validation.max.file', [
                    'attribute' => __('validation.attributes.file'),
                    'max' => Media::MAX_UPLOAD_KB,
                ]),
            ]);
        }

        if ($clientExtension === 'svg') {
            if (! in_array($detectedMime, self::SVG_FINFO_MIMES, true)) {
                throw ValidationException::withMessages([
                    'file' => __(
                        'The uploaded file is not a valid PNG, JPEG, WebP, or SVG image.',
                    ),
                ]);
            }

            try {
                $sanitizedSvg = $this->svgSanitizer->sanitize($rawContents);
            } catch (InvalidArgumentException $exception) {
                throw ValidationException::withMessages([
                    'file' => $exception->getMessage(),
                ]);
            }

            return [
                'mime' => 'image/svg+xml',
                'extension' => 'svg',
                'contents' => $sanitizedSvg,
            ];
        }

        $rasterSpec = self::RASTER_MAP[$detectedMime] ?? null;

        if (
            $rasterSpec === null ||
            ! in_array($clientExtension, $rasterSpec['extensions'], true)
        ) {
            throw ValidationException::withMessages([
                'file' => __(
                    'The uploaded file is not a valid PNG, JPEG, WebP, or SVG image.',
                ),
            ]);
        }

        $imageInfo = @getimagesize($realPath);

        if (
            ! is_array($imageInfo) ||
            $imageInfo[0] <= 0 ||
            $imageInfo[1] <= 0 ||
            $imageInfo[2] !== $rasterSpec['image_type']
        ) {
            throw ValidationException::withMessages([
                'file' => __(
                    'The uploaded file is not a valid PNG, JPEG, WebP, or SVG image.',
                ),
            ]);
        }

        return [
            'mime' => $rasterSpec['mime'],
            'extension' => $rasterSpec['extension'],
            'contents' => $rawContents,
        ];
    }

    private function deletePhysicalFileSafely(
        string $diskName,
        string $path,
        string $operation,
        ?int $mediaId = null,
        ?string $triggerError = null,
    ): void {
        if (
            ! in_array($diskName, Media::ALLOWED_DISKS, true) ||
            ! self::isSafeRelativePath($path)
        ) {
            Log::warning(
                'Skipped physical media deletion due to invalid storage target.',
                [
                    'operation' => $operation,
                    'media_id' => $mediaId,
                    'disk' => $diskName,
                    'path' => $path,
                    'orphan_file' => true,
                    'reason' => 'invalid_storage_target',
                ],
            );

            return;
        }

        try {
            $disk = Storage::disk($diskName);

            if (! $disk->exists($path)) {
                return;
            }

            if (! $disk->delete($path)) {
                Log::error(
                    'Failed to delete physical media file; orphan file may remain on private storage.',
                    array_filter(
                        [
                            'operation' => $operation,
                            'media_id' => $mediaId,
                            'disk' => $diskName,
                            'path' => $path,
                            'orphan_file' => true,
                            'reason' => 'delete_returned_false',
                            'trigger_error' => $triggerError,
                        ],
                        static fn (mixed $value): bool => $value !== null,
                    ),
                );
            }
        } catch (Throwable $exception) {
            Log::error(
                'Exception while deleting physical media file; orphan file may remain on private storage.',
                array_filter(
                    [
                        'operation' => $operation,
                        'media_id' => $mediaId,
                        'disk' => $diskName,
                        'path' => $path,
                        'orphan_file' => true,
                        'reason' => 'exception',
                        'error' => $exception->getMessage(),
                        'trigger_error' => $triggerError,
                    ],
                    static fn (mixed $value): bool => $value !== null,
                ),
            );
        }
    }
}
