<!DOCTYPE html>
@php
    $isPublicPage = str_starts_with($page['component'] ?? '', 'public/');
    $isPreviewPage = (bool) ($page['props']['isPreview'] ?? false);
@endphp
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ! $isPublicPage && ($appearance ?? 'light') == 'dark'])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        @if ($isPreviewPage)
            <meta name="robots" content="noindex, nofollow">
        @endif

        @unless ($isPublicPage)
            {{-- Inline script to apply stored appearance or default light mode immediately --}}
            <script>
                (function() {
                    const appearance = '{{ $appearance ?? "light" }}';

                    if (appearance === 'system') {
                        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

                        if (prefersDark) {
                            document.documentElement.classList.add('dark');
                        }
                    }
                })();
            </script>
        @endunless

        {{-- Inline style to set the HTML background color based on the active surface --}}
        <style>
            @if ($isPublicPage)
                html,
                body {
                    background-color: #060a13;
                }
            @else
                html {
                    background-color: #f4f6fa;
                }

                html.dark {
                    background-color: #070b14;
                }
            @endif
        </style>

        <link rel="icon" href="/favicon.ico" sizes="any">
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ $isPublicPage ? 'Nusavera - Secure Digital Product Studio' : 'Nusavera CMS' }}</title>
        </x-inertia::head>
    </head>
    <body @class(['font-sans antialiased', 'nv-public-body' => $isPublicPage])>
        <x-inertia::app />
    </body>
</html>
