<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class AdminPageController extends Controller
{
    public function dashboard(): Response
    {
        return Inertia::render('dashboard', [
            'adminUsersCount' => User::query()->count(),
            'fixedPages' => $this->fixedPagesMetadata(),
        ]);
    }

    public function pages(): Response
    {
        return Inertia::render('admin/pages', [
            'fixedPages' => $this->fixedPagesMetadata(),
        ]);
    }

    public function media(): Response
    {
        return Inertia::render('admin/media');
    }

    public function inquiries(): Response
    {
        return Inertia::render('admin/inquiries');
    }

    public function preview(): Response
    {
        return Inertia::render('admin/preview', [
            'fixedPages' => $this->fixedPagesMetadata(),
        ]);
    }

    public function activity(): Response
    {
        return Inertia::render('admin/activity');
    }

    public function users(): Response
    {
        $admins = User::query()
            ->select(['id', 'name', 'email', 'email_verified_at', 'created_at'])
            ->orderBy('id')
            ->get()
            ->map(static fn (User $user): array => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'email_verified_at' => $user->email_verified_at?->toIso8601String(),
                'created_at' => $user->created_at?->toIso8601String(),
            ])
            ->values()
            ->all();

        return Inertia::render('admin/users', [
            'admins' => $admins,
        ]);
    }

    public function seo(): Response
    {
        return Inertia::render('admin/seo', [
            'fixedPages' => $this->fixedPagesMetadata(),
        ]);
    }

    public function settings(): Response
    {
        return Inertia::render('admin/settings');
    }

    /**
     * Fixed CMS v1 public pages metadata (structural architecture facts).
     *
     * @return list<array{
     *     key: string,
     *     title: string,
     *     path: string,
     *     essential_section: string,
     *     summary: string
     * }>
     */
    private function fixedPagesMetadata(): array
    {
        return [
            [
                'key' => 'home',
                'title' => 'Home',
                'path' => '/',
                'essential_section' => 'hero_carousel',
                'summary' => 'Hero carousel, services, work process, tech stack, portfolio & flagship products, advantages, and call to action.',
            ],
            [
                'key' => 'about',
                'title' => 'About',
                'path' => '/about',
                'essential_section' => 'about_hero',
                'summary' => 'About hero, studio introduction, vision & mission, and company values.',
            ],
            [
                'key' => 'contact',
                'title' => 'Contact',
                'path' => '/contact',
                'essential_section' => 'contact',
                'summary' => 'Core contact details, interactive Leaflet map, and inquiry submission card.',
            ],
        ];
    }
}
