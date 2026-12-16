<?php

use App\Http\Middleware\HandleLocale;
use App\Models\ContactInquiry;
use App\Models\User;
use Database\Seeders\CmsContentSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

function createInquiry(array $attributes = []): ContactInquiry
{
    return ContactInquiry::query()->create(array_merge([
        'name' => 'Rina Pratama',
        'email' => 'rina@example.test',
        'message' => 'We would like to discuss a custom web application.',
        'status' => ContactInquiry::STATUS_NEW,
    ], $attributes));
}

test('guest can submit a valid inquiry with normalized multiline unicode text and server-assigned new status', function () {
    $response = $this->from(route('contact'))
        ->withSession([HandleLocale::SESSION_KEY => 'id'])
        ->post(route('contact.store'), [
            'name' => "  Budi\nSantoso  ",
            'email' => 'budi@example.test',
            'message' => "  Halo Tim Nusavera 👋\r\nKami ingin konsultasi sistem CMS.\r\nTerima kasih!  ",
            'contact_trap' => '',
            // Forged fields must be ignored server-side
            'status' => ContactInquiry::STATUS_ARCHIVED,
            'id' => 999999,
            'created_at' => '2000-01-01 00:00:00',
        ]);

    $response
        ->assertStatus(303)
        ->assertSessionHasNoErrors();

    expect(ContactInquiry::query()->count())->toBe(1);

    $inquiry = ContactInquiry::query()->firstOrFail();

    expect($inquiry->id)
        ->not->toBe(999999)
        ->and($inquiry->name)
        ->toBe('Budi Santoso')
        ->and($inquiry->email)
        ->toBe('budi@example.test')
        ->and($inquiry->message)
        ->toBe("Halo Tim Nusavera 👋\nKami ingin konsultasi sistem CMS.\nTerima kasih!")
        ->and($inquiry->status)
        ->toBe(ContactInquiry::STATUS_NEW);
});

test('public contact submission rejects invalid payloads and honeypot traps without creating records', function (array $payload, string $expectedErrorKey) {
    $this->from(route('contact'))
        ->post(route('contact.store'), $payload)
        ->assertRedirect(route('contact'))
        ->assertSessionHasErrors($expectedErrorKey);

    expect(ContactInquiry::query()->count())->toBe(0);
})->with([
    'missing required fields' => [
        ['name' => '', 'email' => '', 'message' => ''],
        'name',
    ],
    'whitespace only name' => [
        ['name' => "   \t\n ", 'email' => 'valid@example.test', 'message' => 'Valid inquiry text'],
        'name',
    ],
    'unicode nbsp whitespace only message' => [
        ['name' => 'Test Sender', 'email' => 'valid@example.test', 'message' => "\u{00A0}  \n "],
        'message',
    ],
    'invalid email format' => [
        ['name' => 'Test Sender', 'email' => 'not-an-email', 'message' => 'Valid inquiry text'],
        'email',
    ],
    'name over 100 chars' => [
        ['name' => str_repeat('a', 101), 'email' => 'valid@example.test', 'message' => 'Valid inquiry text'],
        'name',
    ],
    'email over 255 chars' => [
        ['name' => 'Test Sender', 'email' => str_repeat('a', 245).'@example.com', 'message' => 'Valid inquiry text'],
        'email',
    ],
    'message over 5000 chars' => [
        ['name' => 'Test Sender', 'email' => 'valid@example.test', 'message' => str_repeat('x', 5001)],
        'message',
    ],
    'filled honeypot trap' => [
        [
            'name' => 'Bot Sender',
            'email' => 'bot@example.test',
            'message' => 'Automated spam payload',
            'contact_trap' => 'https://spam-link.example',
        ],
        'form',
    ],
]);

test('public contact submission enforces ip rate limit of 5 requests per minute and keeps english locale', function () {
    $ip = '203.0.113.45';
    RateLimiter::clear(md5('contact-inquiry'.$ip));

    for ($attempt = 1; $attempt <= 5; $attempt++) {
        $this->from(route('contact'))
            ->withServerVariables(['REMOTE_ADDR' => $ip])
            ->post(route('contact.store'), [
                'name' => "Sender {$attempt}",
                'email' => "sender{$attempt}@example.test",
                'message' => "Project inquiry number {$attempt}.",
            ])
            ->assertStatus(303);
    }

    expect(ContactInquiry::query()->count())->toBe(5);

    // 6th submission from same IP within the minute is rate limited with 429
    $blocked = $this->from(route('contact'))
        ->withServerVariables(['REMOTE_ADDR' => $ip])
        ->post(route('contact.store'), [
            'name' => 'Sender 6',
            'email' => 'sender6@example.test',
            'message' => 'Blocked inquiry submission.',
        ]);

    $blocked->assertTooManyRequests();
    expect(ContactInquiry::query()->count())->toBe(5);

    // Separate IP remains unaffected
    $this->from(route('contact'))
        ->withServerVariables(['REMOTE_ADDR' => '203.0.113.46'])
        ->post(route('contact.store'), [
            'name' => 'Other IP Sender',
            'email' => 'other@example.test',
            'message' => 'Allowed from different IP.',
        ])
        ->assertStatus(303);

    expect(ContactInquiry::query()->count())->toBe(6);

    // Public /contact POST validation errors use English regardless of admin locale cookie/session
    $this->from(route('contact'))
        ->withSession([HandleLocale::SESSION_KEY => 'id'])
        ->withServerVariables(['REMOTE_ADDR' => '203.0.113.47'])
        ->post(route('contact.store'), [
            'name' => '',
            'email' => 'bad',
            'message' => '',
        ])
        ->assertSessionHasErrors(['name', 'email', 'message']);

    expect(app()->getLocale())->toBe('en');
});

test('guests and unverified users cannot access or mutate admin inquiry endpoints', function () {
    $inquiry = createInquiry();
    $unverified = User::factory()->unverified()->create();

    foreach (['guest' => null, 'unverified' => $unverified] as $actor) {
        $redirectTarget = $actor instanceof User ? route('verification.notice') : route('login');
        if ($actor instanceof User) {
            $this->actingAs($actor);
        } else {
            auth()->logout();
        }

        $this->get(route('admin.inquiries.index'))->assertRedirect($redirectTarget);
        $this->get(route('admin.inquiries.show', $inquiry))->assertRedirect($redirectTarget);
        $this->post(route('admin.inquiries.read', $inquiry))->assertRedirect($redirectTarget);
        $this->patch(route('admin.inquiries.status.update', $inquiry), [
            'status' => ContactInquiry::STATUS_READ,
        ])->assertRedirect($redirectTarget);
    }

    expect($inquiry->fresh()?->status)->toBe(ContactInquiry::STATUS_NEW);
});

test('verified admin sees accurate inbox stats, newest-first pagination, search, status filtering, and zero DB writes on GET', function () {
    $admin = User::factory()->create();

    // Empty database baseline
    $this->actingAs($admin)
        ->get(route('admin.inquiries.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('stats.total', 0)
            ->where('inquiries.total', 0)
            ->has('inquiries.data', 0),
        );

    // Seed 15 inquiries spanning statuses and timestamps
    for ($i = 1; $i <= 12; $i++) {
        createInquiry([
            'name' => sprintf('Archived Sender %02d', $i),
            'email' => "archived{$i}@example.test",
            'message' => "Older archived inquiry #{$i}",
            'status' => ContactInquiry::STATUS_ARCHIVED,
            'created_at' => now()->subDays(20 - $i),
            'updated_at' => now()->subDays(20 - $i),
        ]);
    }

    $readInquiry = createInquiry([
        'name' => 'Citra Wijaya',
        'email' => 'citra@studio.id',
        'message' => 'Discussing 100% custom_portal architecture.',
        'status' => ContactInquiry::STATUS_READ,
        'created_at' => now()->subHours(5),
    ]);
    $contactedInquiry = createInquiry([
        'name' => 'Dodi Kurniawan',
        'email' => 'dodi@enterprise.co.id',
        'message' => 'Discussing 1000 SLA enterprise items.',
        'status' => ContactInquiry::STATUS_CONTACTED,
        'created_at' => now()->subHours(2),
    ]);
    $newestInquiry = createInquiry([
        'name' => 'Ayu Lestari',
        'email' => 'ayu@nusaclient.test',
        'message' => 'Newest inquiry message.',
        'status' => ContactInquiry::STATUS_NEW,
        'created_at' => now()->subMinutes(5),
    ]);

    DB::flushQueryLog();
    DB::enableQueryLog();

    $page1 = $this->actingAs($admin)->get(route('admin.inquiries.index'));
    $page1->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('admin/inquiries')
        ->where('stats.total', 15)
        ->where('stats.new', 1)
        ->where('stats.read', 1)
        ->where('stats.contacted', 1)
        ->where('stats.archived', 12)
        ->where('inquiries.current_page', 1)
        ->where('inquiries.last_page', 2)
        ->where('inquiries.total', 15)
        ->has('inquiries.data', 12)
        ->where('inquiries.data.0.id', $newestInquiry->id)
        ->where('inquiries.data.1.id', $contactedInquiry->id)
        ->where('inquiries.data.2.id', $readInquiry->id)
        ->where('selectedInquiry', null),
    );

    // Page 2 has remaining 3 records
    $this->actingAs($admin)
        ->get(route('admin.inquiries.index', ['page' => 2]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('inquiries.current_page', 2)
            ->has('inquiries.data', 3)
            ->where('stats.total', 15),
        );

    // Search with LIKE wildcards ('100%', 'custom_portal') and name/email matches
    $this->actingAs($admin)
        ->get(route('admin.inquiries.index', ['search' => '100%']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('filters.search', '100%')
            ->where('inquiries.total', 1)
            ->where('inquiries.data.0.id', $readInquiry->id)
            ->where('stats.total', 15),
        );

    $this->actingAs($admin)
        ->get(route('admin.inquiries.index', ['search' => 'nusaclient.test']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('inquiries.total', 1)
            ->where('inquiries.data.0.id', $newestInquiry->id),
        );

    // Combined search + status filtering and invalid status fallback
    $this->actingAs($admin)
        ->get(route('admin.inquiries.index', ['status' => ContactInquiry::STATUS_ARCHIVED, 'search' => 'Archived Sender 05']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('filters.status', ContactInquiry::STATUS_ARCHIVED)
            ->where('inquiries.total', 1),
        );

    $this->actingAs($admin)
        ->get(route('admin.inquiries.index', ['search' => 'NONEXISTENT_FILTER_QUERY']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('inquiries.total', 0)
            ->has('inquiries.data', 0)
            ->where('stats.total', 15),
        );

    $this->actingAs($admin)
        ->get(route('admin.inquiries.index', ['status' => 'bogus_status']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('filters.status', 'all')
            ->where('inquiries.total', 15),
        );

    // GET detail renders without mutating 'new' status
    $this->actingAs($admin)
        ->get(route('admin.inquiries.show', $newestInquiry))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('selectedInquiry.id', $newestInquiry->id)
            ->where('selectedInquiry.status', ContactInquiry::STATUS_NEW),
        );

    $this->actingAs($admin)
        ->get(route('admin.inquiries.show', 999999))
        ->assertNotFound();

    $writeQueries = array_filter(DB::getQueryLog(), static function (array $entry): bool {
        $sql = strtolower(ltrim($entry['query'] ?? ''));

        return str_starts_with($sql, 'insert ')
            || str_starts_with($sql, 'update ')
            || str_starts_with($sql, 'delete ');
    });
    DB::disableQueryLog();

    expect($writeQueries)->toBe([])
        ->and($newestInquiry->fresh()?->status)->toBe(ContactInquiry::STATUS_NEW);
});

test('inquiry lifecycle transitions new to read conditionally, updates statuses safely, preserves archived records, and updates dashboard', function () {
    $admin = User::factory()->create();

    $newInquiry = createInquiry(['name' => 'First Inquiry', 'status' => ContactInquiry::STATUS_NEW]);
    $contactedInquiry = createInquiry(['name' => 'Already Contacted', 'status' => ContactInquiry::STATUS_CONTACTED]);
    $archivedInquiry = createInquiry(['name' => 'Archived One', 'status' => ContactInquiry::STATUS_ARCHIVED]);

    // Dashboard starts with 1 new inquiry out of 3 total
    $this->actingAs($admin)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('newInquiriesCount', 1)
            ->where('totalInquiriesCount', 3)
            ->has('recentInquiries', 3),
        );

    // Auto-read mutation transitions 'new' -> 'read'
    $this->actingAs($admin)
        ->from(route('admin.inquiries.index'))
        ->post(route('admin.inquiries.read', $newInquiry))
        ->assertRedirect(route('admin.inquiries.index'));

    expect($newInquiry->fresh()?->status)->toBe(ContactInquiry::STATUS_READ);

    // Auto-read MUST NOT overwrite 'contacted' or 'archived' or mutate timestamps
    $contactedBefore = $contactedInquiry->updated_at?->toIso8601String();
    $this->travel(3)->seconds();

    $this->actingAs($admin)
        ->post(route('admin.inquiries.read', $contactedInquiry))
        ->assertStatus(303);

    $this->actingAs($admin)
        ->post(route('admin.inquiries.read', $archivedInquiry))
        ->assertStatus(303);

    expect($contactedInquiry->fresh()?->status)->toBe(ContactInquiry::STATUS_CONTACTED)
        ->and($contactedInquiry->fresh()?->updated_at?->toIso8601String())->toBe($contactedBefore)
        ->and($archivedInquiry->fresh()?->status)->toBe(ContactInquiry::STATUS_ARCHIVED);

    // Manual update changes only status (ignores forged name/email/message/created_at) and rejects invalid status
    $originalCreatedAt = $newInquiry->created_at?->toIso8601String();

    $this->actingAs($admin)
        ->patch(route('admin.inquiries.status.update', $newInquiry), [
            'status' => ContactInquiry::STATUS_CONTACTED,
            'name' => 'Forged Name',
            'email' => 'forged@example.test',
            'message' => 'Forged Message',
            'created_at' => '2001-01-01 00:00:00',
        ])
        ->assertStatus(303);

    $freshNew = $newInquiry->fresh();
    expect($freshNew?->status)->toBe(ContactInquiry::STATUS_CONTACTED)
        ->and($freshNew?->name)->toBe('First Inquiry')
        ->and($freshNew?->email)->toBe('rina@example.test')
        ->and($freshNew?->created_at?->toIso8601String())->toBe($originalCreatedAt);

    // Invalid status rejected
    $this->actingAs($admin)
        ->from(route('admin.inquiries.index'))
        ->patch(route('admin.inquiries.status.update', $newInquiry), [
            'status' => 'deleted',
        ])
        ->assertSessionHasErrors('status');

    // Repeated no-op update leaves timestamp unchanged
    $beforeNoop = $freshNew?->updated_at?->toIso8601String();
    $this->travel(3)->seconds();

    $this->actingAs($admin)
        ->patch(route('admin.inquiries.status.update', $newInquiry), [
            'status' => ContactInquiry::STATUS_CONTACTED,
        ])
        ->assertStatus(303);

    expect($newInquiry->fresh()?->updated_at?->toIso8601String())->toBe($beforeNoop);

    // Archive preserves record and archived inquiry can be restored to 'read' or 'new'
    $this->actingAs($admin)
        ->patch(route('admin.inquiries.status.update', $newInquiry), [
            'status' => ContactInquiry::STATUS_ARCHIVED,
        ])
        ->assertStatus(303);

    expect($newInquiry->fresh()?->status)->toBe(ContactInquiry::STATUS_ARCHIVED);

    $this->actingAs($admin)
        ->patch(route('admin.inquiries.status.update', $newInquiry), [
            'status' => ContactInquiry::STATUS_NEW,
        ])
        ->assertStatus(303);

    expect($newInquiry->fresh()?->status)->toBe(ContactInquiry::STATUS_NEW);

    // Dashboard now reflects 1 new inquiry again
    $this->actingAs($admin)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('newInquiriesCount', 1)
            ->where('totalInquiriesCount', 3),
        );
});

test('inquiry payloads remain plain text without leaking to public pages or published site settings', function () {
    Storage::fake(CmsContentSeeder::MEDIA_DISK);
    $this->seed(CmsContentSeeder::class);

    $admin = User::factory()->create();

    $xssPayload = '<script>alert("xss")</script><img src=x onerror=alert(1)> javascript:alert(1) \'; DROP TABLE contact_inquiries; --';

    $this->post(route('contact.store'), [
        'name' => '<b>Script Sender</b>',
        'email' => 'security@example.test',
        'message' => $xssPayload,
    ])->assertStatus(303);

    $saved = ContactInquiry::query()->firstOrFail();
    expect($saved->name)->toBe('<b>Script Sender</b>')
        ->and($saved->message)->toBe($xssPayload);

    // Public pages never expose inquiry content or private records
    foreach (['home', 'about', 'contact'] as $routeName) {
        $this->get(route($routeName))
            ->assertOk()
            ->assertDontSee('security@example.test')
            ->assertDontSee('Script Sender')
            ->assertDontSee('DROP TABLE contact_inquiries');
    }

    // Admin inbox returns unexecuted plain text via Inertia props
    $this->actingAs($admin)
        ->get(route('admin.inquiries.show', $saved))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('selectedInquiry.name', '<b>Script Sender</b>')
            ->where('selectedInquiry.message', $xssPayload),
        );
});
