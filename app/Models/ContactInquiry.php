<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property string $message
 * @property string $status
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
class ContactInquiry extends Model
{
    public const string STATUS_NEW = 'new';

    public const string STATUS_READ = 'read';

    public const string STATUS_CONTACTED = 'contacted';

    public const string STATUS_ARCHIVED = 'archived';

    /**
     * Allowed contact inquiry statuses.
     *
     * @var list<string>
     */
    public const array ALLOWED_STATUSES = [
        self::STATUS_NEW,
        self::STATUS_READ,
        self::STATUS_CONTACTED,
        self::STATUS_ARCHIVED,
    ];

    protected $fillable = ['name', 'email', 'message', 'status'];

    protected $attributes = [
        'status' => self::STATUS_NEW,
    ];
}
