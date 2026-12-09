<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use InvalidArgumentException;

/**
 * @property int $id
 * @property int $document_id
 * @property string $state
 * @property array<string, mixed> $content
 * @property int|null $updated_by
 * @property CarbonImmutable|null $published_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
class ContentSnapshot extends Model
{
    public const string STATE_DRAFT = 'draft';

    public const string STATE_PUBLISHED = 'published';

    /**
     * Allowed snapshot lifecycle states enforced at the application layer.
     *
     * @var list<string>
     */
    public const array ALLOWED_STATES = [
        self::STATE_DRAFT,
        self::STATE_PUBLISHED,
    ];

    protected $fillable = [
        'document_id',
        'state',
        'content',
        'updated_by',
        'published_at',
    ];

    protected static function booted(): void
    {
        static::saving(function (self $snapshot): void {
            if (! in_array($snapshot->state, self::ALLOWED_STATES, true)) {
                throw new InvalidArgumentException(
                    sprintf(
                        'Invalid snapshot state "%s". Allowed states: %s.',
                        (string) $snapshot->state,
                        implode(', ', self::ALLOWED_STATES),
                    ),
                );
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'content' => 'array',
            'published_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<ContentDocument, $this>
     */
    public function document(): BelongsTo
    {
        return $this->belongsTo(ContentDocument::class, 'document_id', 'id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by', 'id');
    }

    /**
     * @return BelongsToMany<Media, $this>
     */
    public function media(): BelongsToMany
    {
        return $this->belongsToMany(
            Media::class,
            'content_snapshot_media',
            'snapshot_id',
            'media_id',
        );
    }
}
