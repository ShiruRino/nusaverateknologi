<?php

namespace App\Services;

use App\Support\SafeUrl;
use DOMDocument;
use DOMElement;
use DOMNode;
use InvalidArgumentException;

final class RestrictedHtmlSanitizer
{
    public const string MODE_BLOCK = 'block';

    public const string MODE_INLINE = 'inline';

    private const string ROOT_ID = 'nv-sanitize-root';

    /**
     * @var list<string>
     */
    private const array BLOCK_ALLOWED_TAGS = [
        'p',
        'br',
        'strong',
        'b',
        'em',
        'i',
        'ul',
        'ol',
        'li',
        'a',
    ];

    /**
     * @var list<string>
     */
    private const array INLINE_ALLOWED_TAGS = [
        'strong',
        'b',
        'em',
        'i',
    ];

    /**
     * Subtrees whose inner content must be removed completely rather than unwrapped.
     *
     * @var list<string>
     */
    private const array DROP_SUBTREE_TAGS = [
        'script',
        'style',
        'iframe',
        'object',
        'embed',
        'svg',
        'math',
        'template',
        'noscript',
        'textarea',
        'title',
        'xmp',
        'noembed',
        'noframes',
    ];

    public function sanitize(string $html, string $mode = self::MODE_BLOCK): string
    {
        if (! in_array($mode, [self::MODE_BLOCK, self::MODE_INLINE], true)) {
            throw new InvalidArgumentException(
                sprintf('Unsupported rich text sanitization mode "%s".', $mode),
            );
        }

        $cleaned = str_replace("\0", '', $html);

        if (trim($cleaned) === '') {
            return '';
        }

        $allowedTags = $mode === self::MODE_INLINE
            ? self::INLINE_ALLOWED_TAGS
            : self::BLOCK_ALLOWED_TAGS;

        $previousErrorHandling = libxml_use_internal_errors(true);
        libxml_clear_errors();

        try {
            $document = new DOMDocument('1.0', 'UTF-8');
            $wrappedHtml = sprintf(
                '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><div id="%s">%s</div></body></html>',
                self::ROOT_ID,
                $cleaned,
            );

            $loaded = $document->loadHTML(
                $wrappedHtml,
                LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING,
            );
            libxml_clear_errors();

            if (! $loaded) {
                return '';
            }
        } finally {
            libxml_use_internal_errors($previousErrorHandling);
        }

        $root = $document->getElementById(self::ROOT_ID);

        if (! ($root instanceof DOMElement)) {
            return '';
        }

        $this->sanitizeChildren($document, $root, $allowedTags, $mode);

        $output = '';

        foreach ($root->childNodes as $child) {
            $serialized = $document->saveHTML($child);

            if (is_string($serialized)) {
                $output .= $serialized;
            }
        }

        return trim($output);
    }

    public function extractReadableText(string $html): string
    {
        $withBreaks = (string) preg_replace(
            '/<\/(p|div|li|ul|ol|h[1-6])>|<br\s*\/?>/i',
            ' ',
            $html,
        );
        $plain = strip_tags($withBreaks);
        $decoded = html_entity_decode($plain, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $normalizedSpaces = str_replace("\u{00A0}", ' ', $decoded);

        return trim((string) preg_replace('/\s+/u', ' ', $normalizedSpaces));
    }

    /**
     * @param  list<string>  $allowedTags
     */
    private function sanitizeChildren(
        DOMDocument $document,
        DOMNode $parent,
        array $allowedTags,
        string $mode,
    ): void {
        $children = [];

        foreach ($parent->childNodes as $child) {
            $children[] = $child;
        }

        foreach ($children as $child) {
            if ($child->nodeType === XML_COMMENT_NODE || $child->nodeType === XML_PI_NODE) {
                $parent->removeChild($child);

                continue;
            }

            if (! ($child instanceof DOMElement)) {
                continue;
            }

            $tagName = strtolower($child->nodeName);

            if (in_array($tagName, self::DROP_SUBTREE_TAGS, true)) {
                $parent->removeChild($child);

                continue;
            }

            $this->sanitizeChildren($document, $child, $allowedTags, $mode);

            if (! in_array($tagName, $allowedTags, true)) {
                while ($child->firstChild !== null) {
                    $parent->insertBefore($child->firstChild, $child);
                }

                $parent->removeChild($child);

                continue;
            }

            $this->sanitizeElementAttributes($child, $tagName, $mode);
        }
    }

    private function sanitizeElementAttributes(
        DOMElement $element,
        string $tagName,
        string $mode,
    ): void {
        $href = $tagName === 'a' && $mode === self::MODE_BLOCK && $element->hasAttribute('href')
            ? $element->getAttribute('href')
            : null;
        $target = $tagName === 'a' && $mode === self::MODE_BLOCK && $element->hasAttribute('target')
            ? $element->getAttribute('target')
            : null;

        while ($element->attributes->length > 0) {
            $attr = $element->attributes->item(0);

            if ($attr === null) {
                break;
            }

            $element->removeAttributeNode($attr);
        }

        if ($tagName !== 'a' || $mode !== self::MODE_BLOCK || $href === null) {
            return;
        }

        if (! SafeUrl::isValid($href)) {
            return;
        }

        $safeHref = trim($href);
        $element->setAttribute('href', $safeHref);

        $isBlankTarget = $target !== null && strtolower(trim($target)) === '_blank';

        if ($isBlankTarget) {
            $element->setAttribute('target', '_blank');
        }

        if ($isBlankTarget || SafeUrl::isExternal($safeHref)) {
            $element->setAttribute('rel', 'noopener noreferrer');
        }
    }
}
