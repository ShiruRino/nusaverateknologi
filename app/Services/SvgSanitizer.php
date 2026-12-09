<?php

namespace App\Services;

use DOMAttr;
use DOMDocument;
use DOMElement;
use DOMNode;
use DOMXPath;
use InvalidArgumentException;

class SvgSanitizer
{
    private const string SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

    private const string XLINK_NAMESPACE = 'http://www.w3.org/1999/xlink';

    private const string XML_NAMESPACE = 'http://www.w3.org/XML/1998/namespace';

    /**
     * Strict allowlist of permitted XML namespaces within SVG documents.
     *
     * @var list<string>
     */
    private const array ALLOWED_NAMESPACES = [
        self::SVG_NAMESPACE,
        self::XLINK_NAMESPACE,
        self::XML_NAMESPACE,
    ];

    /**
     * Strict allowlist of safe SVG structural, graphic, gradient, and filter elements.
     *
     * @var list<string>
     */
    private const array ALLOWED_ELEMENTS = [
        'svg',
        'g',
        'defs',
        'symbol',
        'use',
        'title',
        'desc',
        'metadata',
        'path',
        'rect',
        'circle',
        'ellipse',
        'line',
        'polyline',
        'polygon',
        'text',
        'tspan',
        'clippath',
        'mask',
        'pattern',
        'lineargradient',
        'radialgradient',
        'stop',
        'filter',
        'fegaussianblur',
        'feoffset',
        'feblend',
        'fecolormatrix',
        'fecomponenttransfer',
        'fecomposite',
        'feflood',
        'femerge',
        'femergenode',
        'fedropshadow',
        'image',
        'style',
    ];

    /**
     * Validate and normalize an SVG payload, rejecting active or unsafe content.
     *
     * @throws InvalidArgumentException
     */
    public function sanitize(string $rawSvg): string
    {
        $trimmed = trim($rawSvg);

        if ($trimmed === '' || str_contains($trimmed, "\0")) {
            throw new InvalidArgumentException(
                __('The uploaded SVG file is empty or invalid.'),
            );
        }

        if (preg_match("/<!(?:DOCTYPE|ENTITY)\b/i", $trimmed) === 1) {
            throw new InvalidArgumentException(
                __('The uploaded SVG contains unsafe or disallowed content.'),
            );
        }

        if (preg_match("/<\?(?!xml\b)/i", $trimmed) === 1) {
            throw new InvalidArgumentException(
                __('The uploaded SVG contains unsafe or disallowed content.'),
            );
        }

        $previousErrorHandling = libxml_use_internal_errors(true);
        libxml_clear_errors();

        try {
            $document = new DOMDocument('1.0', 'UTF-8');
            $loaded = $document->loadXML(
                $trimmed,
                LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING,
            );

            $errors = libxml_get_errors();
            libxml_clear_errors();

            if (! $loaded || $errors !== []) {
                throw new InvalidArgumentException(
                    __('The uploaded SVG file is not valid XML.'),
                );
            }
        } finally {
            libxml_use_internal_errors($previousErrorHandling);
        }

        $root = $document->documentElement;

        if (
            ! ($root instanceof DOMElement) ||
            strtolower($root->localName) !== 'svg'
        ) {
            throw new InvalidArgumentException(
                __('The uploaded SVG file must have an <svg> root element.'),
            );
        }

        $this->validateDeclaredNamespaces($document);
        $this->validateNode($root);

        $serialized = $document->saveXML($root);

        if (! is_string($serialized) || trim($serialized) === '') {
            throw new InvalidArgumentException(
                __('The uploaded SVG file could not be processed.'),
            );
        }

        return $serialized;
    }

    private function validateDeclaredNamespaces(DOMDocument $document): void
    {
        $xpath = new DOMXPath($document);
        $namespaceNodes = $xpath->query('//namespace::*');

        if ($namespaceNodes === false) {
            return;
        }

        foreach ($namespaceNodes as $namespaceNode) {
            $uri = trim((string) $namespaceNode->nodeValue);

            if (
                $uri !== '' &&
                ! in_array($uri, self::ALLOWED_NAMESPACES, true)
            ) {
                throw new InvalidArgumentException(
                    __(
                        'The uploaded SVG contains unsafe or disallowed content.',
                    ),
                );
            }
        }
    }

    private function validateNode(DOMNode $node): void
    {
        if (
            $node->nodeType === XML_PI_NODE ||
            $node->nodeType === XML_DOCUMENT_TYPE_NODE ||
            $node->nodeType === XML_ENTITY_REF_NODE
        ) {
            throw new InvalidArgumentException(
                __('The uploaded SVG contains unsafe or disallowed content.'),
            );
        }

        if ($node instanceof DOMElement) {
            $namespace = $node->namespaceURI ?? '';

            if ($namespace !== '' && $namespace !== self::SVG_NAMESPACE) {
                throw new InvalidArgumentException(
                    __(
                        'The uploaded SVG contains unsafe or disallowed content.',
                    ),
                );
            }

            $tagName = strtolower($node->localName);

            if (! in_array($tagName, self::ALLOWED_ELEMENTS, true)) {
                throw new InvalidArgumentException(
                    __(
                        'The uploaded SVG contains unsafe or disallowed content.',
                    ),
                );
            }

            if ($node->hasAttributes()) {
                /** @var DOMAttr $attribute */
                foreach ($node->attributes as $attribute) {
                    $this->validateAttribute($tagName, $attribute);
                }
            }

            if ($tagName === 'style') {
                $this->validateCss($node->textContent);
            }
        }

        $childrenToRemove = [];

        foreach ($node->childNodes as $child) {
            if ($child->nodeType === XML_COMMENT_NODE) {
                $childrenToRemove[] = $child;

                continue;
            }

            $this->validateNode($child);
        }

        foreach ($childrenToRemove as $comment) {
            $node->removeChild($comment);
        }
    }

    private function validateAttribute(
        string $tagName,
        DOMAttr $attribute,
    ): void {
        $attrNamespace = $attribute->namespaceURI ?? '';
        $attrName = strtolower($attribute->localName);

        $this->validateAttributeNamespace($attrNamespace, $attrName);

        $rawValue = $attribute->value;
        $normalized = $this->normalizeForInspection($rawValue);

        if (str_starts_with($attrName, 'on') || $attrName === 'base') {
            throw new InvalidArgumentException(
                __('The uploaded SVG contains unsafe or disallowed content.'),
            );
        }

        if ($this->containsDangerousScheme($normalized)) {
            throw new InvalidArgumentException(
                __('The uploaded SVG contains unsafe or disallowed content.'),
            );
        }

        if (in_array($attrName, ['href', 'src'], true)) {
            $this->validateHrefAttribute($tagName, trim($rawValue));

            return;
        }

        if ($this->containsExternalUrlScheme($normalized)) {
            throw new InvalidArgumentException(
                __('The uploaded SVG contains unsafe or disallowed content.'),
            );
        }

        if ($attrName === 'style') {
            $this->validateCss($rawValue);

            return;
        }

        $decoded = $this->decodeCssForInspection($rawValue);
        $decodedCompact = $this->compactForInspection($decoded);

        if (
            $this->containsDangerousScheme($decodedCompact) ||
            $this->containsExternalUrlScheme($decodedCompact) ||
            str_contains($decodedCompact, 'src(')
        ) {
            throw new InvalidArgumentException(
                __('The uploaded SVG contains unsafe or disallowed content.'),
            );
        }

        if (str_contains($decodedCompact, 'url(')) {
            $this->validateUrlFunctions($decoded);
        }
    }

    private function validateAttributeNamespace(
        string $namespace,
        string $attrName,
    ): void {
        if ($namespace === '' || $namespace === self::SVG_NAMESPACE) {
            return;
        }

        if (
            $namespace === self::XLINK_NAMESPACE &&
            in_array($attrName, ['href', 'title'], true)
        ) {
            return;
        }

        if (
            $namespace === self::XML_NAMESPACE &&
            in_array($attrName, ['space', 'lang', 'id'], true)
        ) {
            return;
        }

        throw new InvalidArgumentException(
            __('The uploaded SVG contains unsafe or disallowed content.'),
        );
    }

    private function validateHrefAttribute(string $tagName, string $value): void
    {
        if ($value === '') {
            return;
        }

        if ($tagName === 'image') {
            if (
                preg_match(
                    '/^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+\/=\s]+$/i',
                    $value,
                ) === 1
            ) {
                return;
            }

            throw new InvalidArgumentException(
                __('The uploaded SVG contains unsafe or disallowed content.'),
            );
        }

        if (preg_match('/^#[A-Za-z0-9_][A-Za-z0-9._:-]*$/', $value) !== 1) {
            throw new InvalidArgumentException(
                __('The uploaded SVG contains unsafe or disallowed content.'),
            );
        }
    }

    private function validateCss(string $css): void
    {
        $decoded = $this->decodeCssForInspection($css);
        $normalized = $this->compactForInspection($decoded);

        if (
            $this->containsDangerousScheme($normalized) ||
            $this->containsExternalUrlScheme($normalized) ||
            str_contains($normalized, '@import') ||
            str_contains($normalized, '@namespace') ||
            str_contains($normalized, '@font-face') ||
            str_contains($normalized, '@charset') ||
            str_contains($normalized, 'expression(') ||
            str_contains($normalized, 'behavior:') ||
            str_contains($normalized, '-moz-binding') ||
            str_contains($normalized, 'image-set(') ||
            str_contains($normalized, 'cross-fade(') ||
            str_contains($normalized, 'src(')
        ) {
            throw new InvalidArgumentException(
                __('The uploaded SVG contains unsafe or disallowed content.'),
            );
        }

        if (str_contains($normalized, 'url(')) {
            $this->validateUrlFunctions($decoded);
        }
    }

    private function validateUrlFunctions(string $decodedValue): void
    {
        $openCount = preg_match_all("/url\s*\(/i", $decodedValue);
        $matchedCount = preg_match_all(
            "/url\s*\(([^)]*)\)/i",
            $decodedValue,
            $matches,
        );

        if (
            ! is_int($openCount) ||
            ! is_int($matchedCount) ||
            $matchedCount === 0 ||
            $openCount !== $matchedCount
        ) {
            throw new InvalidArgumentException(
                __('The uploaded SVG contains unsafe or disallowed content.'),
            );
        }

        foreach ($matches[1] as $reference) {
            $cleaned = trim($reference, " \t\n\r\0\x0B'\"");

            if (
                preg_match('/^#[A-Za-z0-9_][A-Za-z0-9._:-]*$/', $cleaned) !== 1
            ) {
                throw new InvalidArgumentException(
                    __(
                        'The uploaded SVG contains unsafe or disallowed content.',
                    ),
                );
            }
        }
    }

    private function decodeCssForInspection(string $css): string
    {
        $decoded = html_entity_decode($css, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $withoutComments = (string) preg_replace(
            "/\/\*[\s\S]*?\*\//",
            '',
            $decoded,
        );

        if (str_contains($withoutComments, '/*')) {
            throw new InvalidArgumentException(
                __('The uploaded SVG contains unsafe or disallowed content.'),
            );
        }

        // Decode CSS Syntax Level 3 escapes in a single left-to-right pass.
        return (string) preg_replace_callback(
            '/\\\\(?:(\r\n|\r|\n|\f)|([0-9a-fA-F]{1,6})(?:\r\n|[ \t\r\n\f])?|([^\r\n\f0-9a-fA-F]))/',
            static function (array $matches): string {
                if ($matches[1] !== '') {
                    return '';
                }

                if ($matches[2] !== '') {
                    $codePoint = hexdec($matches[2]);

                    if (
                        $codePoint <= 0 ||
                        $codePoint > 0x10FFFF ||
                        ($codePoint >= 0xD800 && $codePoint <= 0xDFFF)
                    ) {
                        return "\u{FFFD}";
                    }

                    return mb_chr((int) $codePoint, 'UTF-8');
                }

                return $matches[3];
            },
            $withoutComments,
        );
    }

    private function normalizeForInspection(string $value): string
    {
        $decoded = html_entity_decode($value, ENT_QUOTES | ENT_HTML5, 'UTF-8');

        return $this->compactForInspection($decoded);
    }

    private function compactForInspection(string $value): string
    {
        return strtolower((string) preg_replace('/[\x00-\x20]+/', '', $value));
    }

    private function containsDangerousScheme(string $normalized): bool
    {
        foreach (
            [
                'javascript:',
                'vbscript:',
                'data:text/',
                'data:image/svg',
                'data:application/',
            ] as $forbidden
        ) {
            if (str_contains($normalized, $forbidden)) {
                return true;
            }
        }

        return false;
    }

    private function containsExternalUrlScheme(string $normalized): bool
    {
        foreach (
            ['http:', 'https:', 'ftp:', 'file:', 'blob:', 'filesystem:', '//'] as $forbidden
        ) {
            if (str_contains($normalized, $forbidden)) {
                return true;
            }
        }

        return false;
    }
}
