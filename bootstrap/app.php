<?php

use App\Exceptions\PublishedContentUnavailableException;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\HandleLocale;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->encryptCookies(
            except: ['appearance', 'sidebar_state', 'admin_locale'],
        );

        $middleware->trimStrings(except: ['content.*.url', 'content.*_url']);

        $middleware->web(
            append: [
                HandleAppearance::class,
                HandleLocale::class,
                HandleInertiaRequests::class,
                AddLinkHeadersForPreloadedAssets::class,
            ],
        );
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(
            function (
                PublishedContentUnavailableException $exception,
                Request $request,
            ) {
                if ($request->expectsJson()) {
                    return response()->json(
                        [
                            'message' => 'Site content is temporarily unavailable.',
                        ],
                        503,
                        ['Cache-Control' => 'private, no-store'],
                    );
                }

                return response()->view(
                    'errors.503',
                    [],
                    503,
                    ['Cache-Control' => 'private, no-store'],
                );
            },
        );

        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') ||
                $request->expectsJson(),
        );
    })
    ->create();
