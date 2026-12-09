<?php

namespace App\Exceptions;

use RuntimeException;
use Throwable;

class MediaInUseException extends RuntimeException
{
    /**
     * @param  list<array{document_key: string, state: string}>  $usages
     */
    public function __construct(
        public readonly array $usages = [],
        ?string $message = null,
        ?Throwable $previous = null,
    ) {
        parent::__construct($message ?? self::formatMessage($usages), 409, $previous);
    }

    /**
     * @param  list<array{document_key: string, state: string}>  $usages
     */
    private static function formatMessage(array $usages): string
    {
        if ($usages === []) {
            return __('This media asset cannot be deleted because it is currently referenced by active content.');
        }

        $formatted = array_map(
            static fn (array $usage): string => sprintf('%s (%s)', $usage['document_key'], $usage['state']),
            $usages,
        );

        return __('This media asset cannot be deleted because it is currently referenced by: :usages.', [
            'usages' => implode(', ', array_unique($formatted)),
        ]);
    }
}
