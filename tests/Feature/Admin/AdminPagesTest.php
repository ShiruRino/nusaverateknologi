<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

dataset('admin_shell_routes', [
    'dashboard' => ['dashboard', 'dashboard'],
    'pages' => ['admin.pages.index', 'admin/pages'],
    'media' => ['admin.media.index', 'admin/media'],
    'inquiries' => ['admin.inquiries.index', 'admin/inquiries'],
    'preview' => ['admin.preview.index', 'admin/preview'],
    'activity' => ['admin.activity.index', 'admin/activity'],
    'users' => ['admin.users.index', 'admin/users'],
    'seo' => ['admin.seo.index', 'admin/seo'],
    'settings' => ['admin.settings.index', 'admin/settings'],
]);

test('guests are redirected to login for admin routes', function (string $routeName) {
    $response = $this->get(route($routeName));

    $response->assertRedirect(route('login'));
})->with('admin_shell_routes');

test('unverified users are redirected to email verification for admin routes', function (string $routeName) {
    $user = User::factory()->unverified()->create();

    $response = $this->actingAs($user)->get(route($routeName));

    $response->assertRedirect(route('verification.notice'));
})->with('admin_shell_routes');

test('verified admin users can access all admin shell routes', function (string $routeName, string $component) {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->get(route($routeName));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component($component),
    );
})->with('admin_shell_routes');

test('dashboard provides accurate admin count and fixed pages metadata', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->get(route('dashboard'));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        ->where('adminUsersCount', 1)
        ->has('fixedPages', 3)
        ->where('fixedPages.0.key', 'home')
        ->where('fixedPages.1.key', 'about')
        ->where('fixedPages.2.key', 'contact'),
    );
});

test('admin users shell exposes only safe administrator attributes', function () {
    $user = User::factory()->create([
        'name' => 'Nusavera Admin',
        'email' => 'admin@nusavera.test',
    ]);

    $response = $this->actingAs($user)->get(route('admin.users.index'));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('admin/users')
        ->has('admins', 1, fn (Assert $admin) => $admin
            ->where('id', $user->id)
            ->where('name', 'Nusavera Admin')
            ->where('email', 'admin@nusavera.test')
            ->has('email_verified_at')
            ->has('created_at')
            ->missing('password')
            ->missing('remember_token')
            ->missing('two_factor_secret')
            ->missing('two_factor_recovery_codes'),
        ),
    );
});
