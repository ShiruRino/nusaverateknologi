<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * @property int $id
 * @property string $disk
 * @property string $path
 * @property string $original_name
 * @property string $mime_type
 * @property int $size
 * @property string $alt_text
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
class Media extends Model
{
    public const string DISK_LOCAL = 'local';

    public const int MAX_UPLOAD_KB = 5120;

    /**
     * Allowed private disks served by the media delivery controller.
     *
     * @var list<string>
     */
    public const array ALLOWED_DISKS = [self::DISK_LOCAL];

    /**
     * Canonical MIME types accepted by the Media Library.
     *
     * @var list<string>
     */
    public const array ALLOWED_MIME_TYPES = [
        'image/png',
        'image/jpeg',
        'image/webp',
        'image/svg+xml',
    ];

    /**
     * Allowed file extensions mapped to supported image formats.
     *
     * @var list<string>
     */
    public const array ALLOWED_EXTENSIONS = [
        'png',
        'jpg',
        'jpeg',
        'webp',
        'svg',
    ];

    protected $table = 'media';

    protected $fillable = [
        'disk',
        'path',
        'original_name',
        'mime_type',
        'size',
        'alt_text',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'size' => 'integer',
        ];
    }

    /**
     * @return BelongsToMany<ContentSnapshot, $this>
     */
    public function snapshots(): BelongsToMany
    {
        return $this->belongsToMany(
            ContentSnapshot::class,
            'content_snapshot_media',
            'media_id',
            'snapshot_id',
        );
    }

    public function isPublished(): bool
    {
        return $this->snapshots()
            ->where('state', ContentSnapshot::STATE_PUBLISHED)
            ->exists();
    }

    public function isReferenced(): bool
    {
        return $this->snapshots()->exists();
    }
}
