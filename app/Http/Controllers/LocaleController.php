<?php

namespace App\Http\Controllers;

use App\Http\Middleware\HandleLocale;
use App\Http\Requests\UpdateLocaleRequest;
use Illuminate\Http\RedirectResponse;

class LocaleController extends Controller
{
    public function update(UpdateLocaleRequest $request): RedirectResponse
    {
        /** @var string $locale */
        $locale = $request->validated('locale');

        $request->session()->put(HandleLocale::SESSION_KEY, $locale);

        return back(fallback: route('login'))->withCookie(
            cookie(
                name: HandleLocale::COOKIE_NAME,
                value: $locale,
                minutes: 60 * 24 * 365,
                path: '/',
                domain: null,
                secure: null,
                httpOnly: false,
                raw: false,
                sameSite: 'lax',
            ),
        );
    }
}
