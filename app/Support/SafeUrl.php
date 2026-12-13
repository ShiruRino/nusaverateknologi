<?php

namespace App\Support;

final class SafeUrl
{
    private const array ALLOWED_SCHEMES = ['https', 'http', 'mailto', 'tel'];

    /**
     * Determine whether a raw URL contains ASCII control characters.
     */
    public static function hasControlCharacter(string $url): bool
    {
        return preg_match('/[\x00-\x1F\x7F]/', $url) === 1;
    }

    /**
     * Determine whether a URL string is safe for public links and CTAs.
     */
    public static function isValid(?string $url): bool
    {
        if ($url === null) {
            return false;
        }

        // Reject ASCII control characters anywhere in raw input to prevent scheme obfuscation.
        if (self::hasControlCharacter($url)) {
            return false;
        }

        $trimmed = trim($url);

        if ($trimmed === '') {
            return false;
        }

        if (
            str_starts_with($trimmed, '//') ||
            str_starts_with($trimmed, '/\\') ||
            str_starts_with($trimmed, '\\\\')
        ) {
            return false;
        }

        if (str_starts_with($trimmed, '/') || str_starts_with($trimmed, '#')) {
            return true;
        }

        if (preg_match('/^([a-z][a-z0-9+.-]*):/i', $trimmed, $matches) !== 1) {
            return false;
        }

        $scheme = strtolower($matches[1]);

        if (! in_array($scheme, self::ALLOWED_SCHEMES, true)) {
            return false;
        }

        if ($scheme === 'http' || $scheme === 'https') {
            $parsed = parse_url($trimmed);

            return is_array($parsed) &&
                isset($parsed['host']) &&
                $parsed['host'] !== '';
        }

        $target = trim(substr($trimmed, strlen($scheme) + 1));

        return $target !== '';
    }

    public static function isExternal(string $url): bool
    {
        if (self::hasControlCharacter($url)) {
            return false;
        }

        $trimmed = trim($url);

        return str_starts_with(strtolower($trimmed), 'https://') ||
            str_starts_with(strtolower($trimmed), 'http://');
    }
}
