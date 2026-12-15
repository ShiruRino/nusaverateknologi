<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * Raised when required published CMS snapshots are missing or invalid for a public route.
 */
class PublishedContentUnavailableException extends RuntimeException
{
    public function __construct(string $message = 'Published CMS content is temporarily unavailable.')
    {
        parent::__construct($message);
    }

    /**
     * Suppress duplicate framework exception trace logging when context was already logged.
     */
    public function report(): bool
    {
        return false;
    }
}
