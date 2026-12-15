<?php

use Database\Seeders\CmsContentSeeder;
use Illuminate\Support\Facades\Storage;

test('returns a successful response', function () {
    Storage::fake(CmsContentSeeder::MEDIA_DISK);
    $this->seed(CmsContentSeeder::class);

    $response = $this->get(route('home'));

    $response->assertOk();
});
