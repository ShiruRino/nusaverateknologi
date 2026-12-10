<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * @property int $id
 * @property string $key
 * @property string $type
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
class ContentDocument extends Model
{
    public const string KEY_HOME = 'home';

    public const string KEY_ABOUT = 'about';

    public const string KEY_CONTACT = 'contact';

    public const string KEY_SITE_SETTINGS = 'site_settings';

    public const string TYPE_PAGE = 'page';

    public const string TYPE_GLOBAL_SETTINGS = 'global_settings';

    /**
     * Fixed public page document keys manageable via Page Management & Editor.
     *
     * @var list<string>
     */
    public const array PAGE_KEYS = [
        self::KEY_HOME,
        self::KEY_ABOUT,
        self::KEY_CONTACT,
    ];

    /**
     * Fixed CMS document registry mapping key => type.
     *
     * @var array<string, string>
     */
    public const array REGISTRY = [
        self::KEY_HOME => self::TYPE_PAGE,
        self::KEY_ABOUT => self::TYPE_PAGE,
        self::KEY_CONTACT => self::TYPE_PAGE,
        self::KEY_SITE_SETTINGS => self::TYPE_GLOBAL_SETTINGS,
    ];

    protected $fillable = ['key', 'type'];

    /**
     * @return HasMany<ContentSnapshot, $this>
     */
    public function snapshots(): HasMany
    {
        return $this->hasMany(ContentSnapshot::class, 'document_id', 'id');
    }

    /**
     * @return HasOne<ContentSnapshot, $this>
     */
    public function draftSnapshot(): HasOne
    {
        return $this->hasOne(
            ContentSnapshot::class,
            'document_id',
            'id',
        )->where('state', ContentSnapshot::STATE_DRAFT);
    }

    /**
     * @return HasOne<ContentSnapshot, $this>
     */
    public function publishedSnapshot(): HasOne
    {
        return $this->hasOne(
            ContentSnapshot::class,
            'document_id',
            'id',
        )->where('state', ContentSnapshot::STATE_PUBLISHED);
    }
}
