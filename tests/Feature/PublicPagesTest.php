<?php

use Inertia\Testing\AssertableInertia as Assert;

test('public home page renders with expected inertia component', function () {
    $response = $this->get(route('home'));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('public/home')
        ->where('isPreview', false),
    );
});

test('public about page renders with expected inertia component', function () {
    $response = $this->get(route('about'));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('public/about')
        ->where('isPreview', false),
    );
});

test('public contact page renders with expected inertia component', function () {
    $response = $this->get(route('contact'));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('public/contact')
        ->where('isPreview', false),
    );
});

test('inactive legacy html and php routes are not exposed', function (string $uri) {
    $response = $this->get($uri);

    $response->assertNotFound();
})->with([
    '/portfolio',
    '/portfolio.html',
    '/blog',
    '/blog.html',
    '/index.html',
    '/about.html',
    '/contacts.html',
    '/php/contact.php',
]);
