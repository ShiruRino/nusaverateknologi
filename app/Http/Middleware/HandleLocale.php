<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\App;
use Symfony\Component\HttpFoundation\Response;

class HandleLocale
{
    /**
     * Supported admin & authentication interface locales.
     *
     * @var list<string>
     */
    public const SUPPORTED_LOCALES = ['id', 'en'];

    public const DEFAULT_LOCALE = 'id';

    public const SESSION_KEY = 'admin_locale';

    public const COOKIE_NAME = 'admin_locale';

    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $adminLocale = self::resolveAdminLocale($request);

        if ($this->isPublicWebsiteRequest($request)) {
            App::setLocale('en');
            Carbon::setLocale('en');
        } else {
            App::setLocale($adminLocale);
            Carbon::setLocale($adminLocale);
        }

        return $next($request);
    }

    /**
     * Resolve the active admin/auth locale from session or cookie with safe fallback.
     */
    public static function resolveAdminLocale(Request $request): string
    {
        $sessionLocale = $request->hasSession()
            ? $request->session()->get(self::SESSION_KEY)
            : null;

        if (is_string($sessionLocale) && in_array($sessionLocale, self::SUPPORTED_LOCALES, true)) {
            return $sessionLocale;
        }

        $cookieLocale = $request->cookie(self::COOKIE_NAME);

        if (is_string($cookieLocale) && in_array($cookieLocale, self::SUPPORTED_LOCALES, true)) {
            return $cookieLocale;
        }

        return self::DEFAULT_LOCALE;
    }

    /**
     * Public company profile pages keep their own language and are excluded from admin localization.
     */
    private function isPublicWebsiteRequest(Request $request): bool
    {
        return $request->is('/', 'about', 'contact');
    }
}
