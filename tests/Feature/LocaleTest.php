<?php

use App\Http\Middleware\HandleLocale;
use App\Models\User;
use Database\Seeders\CmsContentSeeder;
use Illuminate\Support\Facades\Storage;
use Inertia\Ssr\Gateway;
use Inertia\Ssr\Response as SsrResponse;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Extract the rendered HTML document title and whether Inertia SSR hydrated it.
 *
 * @return array{title: string, isSsr: bool}
 */
function extractHtmlTitle(string $html): array
{
    $matched = preg_match(
        '/<title(?P<inertia>\s+data-inertia="")?>(?P<title>.*?)<\/title>/s',
        $html,
        $matches,
    );

    expect($matched)->toBe(1);

    return [
        'title' => html_entity_decode(
            trim($matches['title']),
            ENT_QUOTES,
            'UTF-8',
        ),
        'isSsr' => $matches['inertia'] !== '',
    ];
}

test(
    'admin and auth pages default to Bahasa Indonesia when no locale preference is stored',
    function () {
        $loginResponse = $this->get(route('login'));

        $loginResponse
            ->assertOk()
            ->assertSee('<html lang="id"', false)
            ->assertInertia(
                fn (Assert $page) => $page
                    ->component('auth/login')
                    ->where('locale', 'id'),
            );

        $user = User::factory()->create();

        $dashboardResponse = $this->actingAs($user)->get(route('dashboard'));

        $dashboardResponse
            ->assertOk()
            ->assertSee('<html lang="id"', false)
            ->assertInertia(
                fn (Assert $page) => $page
                    ->component('dashboard')
                    ->where('locale', 'id'),
            );
    },
);

test(
    'public website pages remain unaffected by admin locale preference',
    function (string $routeName, string $expectedSsrTitle) {
        Storage::fake(CmsContentSeeder::MEDIA_DISK);
        $this->seed(CmsContentSeeder::class);

        $response = $this->withSession([HandleLocale::SESSION_KEY => 'id'])
            ->withUnencryptedCookie(HandleLocale::COOKIE_NAME, 'id')
            ->get(route($routeName));

        $response->assertOk()->assertSee('<html lang="en"', false);

        ['title' => $title] = extractHtmlTitle(
            (string) $response->getContent(),
        );

        expect($title)
            ->toBe($expectedSsrTitle)
            ->not->toContain('Nusavera CMS')
            ->not->toContain('Laravel');
    },
)->with([
    'home' => ['home', 'Nusavera - Secure Digital Product Studio'],
    'about' => ['about', 'About Nusavera - Secure Digital Product Studio'],
    'contact' => ['contact', 'Contact Nusavera - Start a Project'],
]);

test(
    'authenticated admin can switch locale and preference persists across requests',
    function () {
        $user = User::factory()->create();

        $switchToEn = $this->actingAs($user)
            ->from(route('dashboard'))
            ->post(route('locale.update'), ['locale' => 'en']);

        $switchToEn
            ->assertSessionHasNoErrors()
            ->assertSessionHas(HandleLocale::SESSION_KEY, 'en')
            ->assertPlainCookie(HandleLocale::COOKIE_NAME, 'en')
            ->assertRedirect(route('dashboard'));

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertSee('<html lang="en"', false)
            ->assertInertia(fn (Assert $page) => $page->where('locale', 'en'));

        $switchToId = $this->actingAs($user)
            ->from(route('dashboard'))
            ->post(route('locale.update'), ['locale' => 'id']);

        $switchToId
            ->assertSessionHasNoErrors()
            ->assertSessionHas(HandleLocale::SESSION_KEY, 'id')
            ->assertPlainCookie(HandleLocale::COOKIE_NAME, 'id')
            ->assertRedirect(route('dashboard'));
    },
);

test(
    'guest on login page can switch locale and persists via cookie',
    function () {
        $response = $this->from(route('login'))->post(route('locale.update'), [
            'locale' => 'en',
        ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertPlainCookie(HandleLocale::COOKIE_NAME, 'en')
            ->assertRedirect(route('login'));

        $this->withUnencryptedCookie(HandleLocale::COOKIE_NAME, 'en')
            ->get(route('login'))
            ->assertOk()
            ->assertSee('<html lang="en"', false)
            ->assertInertia(fn (Assert $page) => $page->where('locale', 'en'));
    },
);

test(
    'unsupported locale values are rejected and do not corrupt stored preference',
    function (mixed $invalidLocale) {
        $user = User::factory()->create();

        $response = $this->actingAs($user)
            ->withSession([HandleLocale::SESSION_KEY => 'en'])
            ->from(route('dashboard'))
            ->post(route('locale.update'), ['locale' => $invalidLocale]);

        $response
            ->assertSessionHasErrors('locale')
            ->assertRedirect(route('dashboard'));

        expect(session(HandleLocale::SESSION_KEY))->toBe('en');
    },
)->with([
    'french' => ['fr'],
    'empty' => [''],
    'variant' => ['id_ID'],
    'numeric' => [123],
]);

test(
    'tampered locale cookie safely falls back to Bahasa Indonesia',
    function () {
        $this->withUnencryptedCookie(HandleLocale::COOKIE_NAME, 'jp')
            ->get(route('login'))
            ->assertOk()
            ->assertSee('<html lang="id"', false)
            ->assertInertia(fn (Assert $page) => $page->where('locale', 'id'));
    },
);

test(
    'backend authentication error messages follow active admin locale',
    function () {
        $user = User::factory()->create();

        $indonesianAttempt = $this->from(route('login'))->post(
            route('login.store'),
            [
                'email' => $user->email,
                'password' => 'wrong-password',
            ],
        );

        $indonesianAttempt->assertSessionHasErrors([
            'email' => 'Email atau kata sandi tidak sesuai dengan data kami.',
        ]);

        $englishAttempt = $this->withSession([
            HandleLocale::SESSION_KEY => 'en',
        ])
            ->from(route('login'))
            ->post(route('login.store'), [
                'email' => $user->email,
                'password' => 'wrong-password',
            ]);

        $englishAttempt->assertSessionHasErrors([
            'email' => 'These credentials do not match our records.',
        ]);
    },
);

test(
    'admin html renders Nusavera CMS favicon tags and title without Laravel branding',
    function (string $locale, string $expectedSsrTitle) {
        $response = $this->withSession([
            HandleLocale::SESSION_KEY => $locale,
        ])->get(route('login'));

        $response
            ->assertOk()
            ->assertSee('href="/favicon.ico"', false)
            ->assertSee('href="/favicon-32x32.png"', false)
            ->assertSee('href="/favicon-16x16.png"', false)
            ->assertSee('href="/apple-touch-icon.png"', false)
            ->assertDontSee('favicon.svg', false)
            ->assertDontSee('<title>Laravel</title>', false);

        ['title' => $title, 'isSsr' => $isSsr] = extractHtmlTitle(
            (string) $response->getContent(),
        );

        if ($isSsr) {
            expect($title)->toBe($expectedSsrTitle);
        } else {
            expect($title)->toBe('Nusavera CMS');
        }

        expect($title)->toContain('Nusavera CMS')->not->toContain('Laravel');
    },
)->with([
    'indonesian default' => ['id', 'Masuk - Nusavera CMS'],
    'english' => ['en', 'Log in - Nusavera CMS'],
]);

test(
    'admin html preserves Nusavera CMS favicons and localized title when Inertia SSR responds',
    function () {
        $this->app->instance(
            Gateway::class,
            new class implements Gateway
            {
                public function dispatch(array $page): ?SsrResponse
                {
                    return new SsrResponse(
                        '<title data-inertia="">Masuk - Nusavera CMS</title>',
                        '<div id="app" data-server-rendered="true"></div>',
                    );
                }
            },
        );

        $response = $this->get(route('login'));

        $response
            ->assertOk()
            ->assertSee('href="/favicon.ico"', false)
            ->assertSee('href="/favicon-32x32.png"', false)
            ->assertSee('href="/favicon-16x16.png"', false)
            ->assertSee('href="/apple-touch-icon.png"', false)
            ->assertDontSee('favicon.svg', false)
            ->assertDontSee('<title>Laravel</title>', false);

        ['title' => $title, 'isSsr' => $isSsr] = extractHtmlTitle(
            (string) $response->getContent(),
        );

        expect($isSsr)->toBeTrue()->and($title)->toBe('Masuk - Nusavera CMS');
    },
);
