<?php

use App\Services\RestrictedHtmlSanitizer;
use App\Support\SafeUrl;

it(
    'preserves clean plain text without adding paragraph wrappers',
    function (): void {
        $sanitizer = new RestrictedHtmlSanitizer;

        expect(
            $sanitizer->sanitize(
                'Simple studio tagline',
                RestrictedHtmlSanitizer::MODE_INLINE,
            ),
        )
            ->toBe('Simple studio tagline')
            ->and(
                $sanitizer->sanitize(
                    'Plain text block without tags',
                    RestrictedHtmlSanitizer::MODE_BLOCK,
                ),
            )
            ->toBe('Plain text block without tags');
    },
);

it(
    'preserves valid seeded block and inline markup including literal quotes',
    function (): void {
        $sanitizer = new RestrictedHtmlSanitizer;

        $blockInput =
            '<p><strong>Nusavera Teknologi</strong> is a software development studio focused on building secure, structured, and business-ready digital systems. We believe that every line of code should deliver clear, long-term value for the organizations we serve.</p><p>With a team of experienced engineers and product thinkers, we help businesses design and build web applications, mobile apps, operational dashboards, and API-driven platforms that remain stable, manageable, and aligned with real-world business processes.</p><p>Through transparent collaboration and strong technical discipline, we turn complex business challenges into reliable digital solutions that grow alongside our clients.</p>';
        $inlineInput =
            'Building digital solutions that stay <strong>"Legacy"</strong>—solid, lasting, and built for the long term.';

        expect(
            $sanitizer->sanitize(
                $blockInput,
                RestrictedHtmlSanitizer::MODE_BLOCK,
            ),
        )
            ->toBe($blockInput)
            ->and(
                $sanitizer->sanitize(
                    $inlineInput,
                    RestrictedHtmlSanitizer::MODE_INLINE,
                ),
            )
            ->toBe($inlineInput);
    },
);

it(
    'removes dangerous subtrees completely and unwraps disallowed markup',
    function (): void {
        $sanitizer = new RestrictedHtmlSanitizer;

        $dirtyBlock =
            '<div class="wrapper" onclick="alert(1)"><p style="color:red">Intro <span>text</span></p><script>alert("xss")</script><style>body{display:none}</style><iframe src="https://evil.test">fallback</iframe><svg><script>evil()</script></svg></div>';

        expect(
            $sanitizer->sanitize(
                $dirtyBlock,
                RestrictedHtmlSanitizer::MODE_BLOCK,
            ),
        )->toBe('<p>Intro text</p>');

        $dirtyInline =
            '<p onclick="evil()">Mission <strong>core</strong> <a href="https://evil.test">link</a> <script>steal()</script></p>';

        expect(
            $sanitizer->sanitize(
                $dirtyInline,
                RestrictedHtmlSanitizer::MODE_INLINE,
            ),
        )->toBe('Mission <strong>core</strong> link');
    },
);

it(
    'enforces safe anchor hrefs and noopener noreferrer for external and blank links',
    function (): void {
        $sanitizer = new RestrictedHtmlSanitizer;

        $html =
            '<p><a href="/contact" class="btn">Contact</a> <a href="https://example.com/docs" onclick="evil()">Docs</a> <a href="javascript:alert(1)">Bad</a> <a href="\x01javascript:alert(2)">Obfuscated</a></p>';

        $sanitized = $sanitizer->sanitize(
            $html,
            RestrictedHtmlSanitizer::MODE_BLOCK,
        );

        expect($sanitized)
            ->toContain('<a href="/contact">Contact</a>')
            ->toContain(
                '<a href="https://example.com/docs" rel="noopener noreferrer">Docs</a>',
            )
            ->toContain('<a>Bad</a>')
            ->not->toContain('javascript:')
            ->not->toContain('onclick')
            ->not->toContain('class=');
    },
);

it(
    'strips anchor href attributes containing control characters while keeping normal trimmed spacing',
    function (): void {
        $sanitizer = new RestrictedHtmlSanitizer;

        $html =
            "<p><a href=\"\n/contact\">Newline</a> <a href=\"https://example.com\r\">CR</a> <a href=\"  /about  \">Spaced</a></p>";

        $sanitized = $sanitizer->sanitize(
            $html,
            RestrictedHtmlSanitizer::MODE_BLOCK,
        );

        expect($sanitized)->toBe(
            '<p><a>Newline</a> <a>CR</a> <a href="/about">Spaced</a></p>',
        );
    },
);

it(
    'extracts readable text cleanly and treats markup-only input as empty',
    function (): void {
        $sanitizer = new RestrictedHtmlSanitizer;

        expect($sanitizer->extractReadableText('<p><br></p><p>&nbsp;</p>'))
            ->toBe('')
            ->and($sanitizer->extractReadableText('<p>First</p><p>Second</p>'))
            ->toBe('First Second');
    },
);

it('validates safe url targets strictly', function (
    string $url,
    bool $expected,
): void {
    expect(SafeUrl::isValid($url))->toBe($expected);
})->with([
    'relative root path' => ['/contact', true],
    'spaced relative root path' => ['  /contact  ', true],
    'anchor target' => ['#services', true],
    'https url' => ['https://nusaverateknologi.com/about', true],
    'http url' => ['http://localhost:8000', true],
    'mailto link' => ['mailto:admin@nusaverateknologi.com', true],
    'tel link' => ['tel:+628123456789', true],
    'protocol relative double slash' => ['//evil.test/phish', false],
    'backslash slash' => ['/\\evil.test', false],
    'double backslash' => ['\\\\evil.test', false],
    'javascript scheme' => ['javascript:alert(1)', false],
    'control char prefixed javascript' => ["\x01javascript:alert(1)", false],
    'leading newline relative url' => ["\n/contact", false],
    'leading tab https url' => ["\thttps://example.com", false],
    'trailing carriage return url' => ["/contact\r", false],
    'del control character url' => ["/contact\x7F", false],
    'newline only url' => ["\n", false],
    'data scheme' => ['data:text/html,<script>alert(1)</script>', false],
    'vbscript scheme' => ['vbscript:msgbox(1)', false],
    'relative without leading slash' => ['contact', false],
    'empty host https' => ['https://', false],
    'empty mailto' => ['mailto:', false],
]);

it(
    'guards external url detection against control characters',
    function (): void {
        expect(SafeUrl::isExternal('https://example.com'))
            ->toBeTrue()
            ->and(SafeUrl::isExternal('  http://localhost:8000  '))
            ->toBeTrue()
            ->and(SafeUrl::isExternal("\nhttps://example.com"))
            ->toBeFalse()
            ->and(SafeUrl::isExternal("https://example.com\r"))
            ->toBeFalse()
            ->and(SafeUrl::isExternal('/contact'))
            ->toBeFalse();
    },
);
