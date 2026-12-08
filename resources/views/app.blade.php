<!DOCTYPE html>
@php
    $isPublicPage = str_starts_with($page['component'] ?? '', 'public/');
@endphp
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ($appearance ?? 'light') == 'dark'])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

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
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name', 'Laravel') }}</title>
        </x-inertia::head>
    </head>
    <body @class(['font-sans antialiased', 'nv-public-body' => $isPublicPage])>
        <x-inertia::app />
    </body>
</html>
