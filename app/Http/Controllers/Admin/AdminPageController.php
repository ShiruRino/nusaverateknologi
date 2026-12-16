<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContactInquiry;
use App\Models\User;
use App\Services\PageContentSnapshotService;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AdminPageController extends Controller
{
    public function __construct(
        private readonly PageContentSnapshotService $snapshotService,
    ) {}

    public function dashboard(): Response
    {
        $managedPages = $this->snapshotService->managedPagesSummary();
        $unpublishedPagesCount = count(
            array_filter(
                $managedPages,
                static fn (array $page): bool => $page['has_unpublished_changes'],
            ),
        );
        $publishedPagesCount = count(
            array_filter(
                $managedPages,
                static fn (array $page): bool => $page['is_published'],
            ),
        );

        $newInquiriesCount = ContactInquiry::query()
            ->where('status', ContactInquiry::STATUS_NEW)
            ->count();
        $totalInquiriesCount = ContactInquiry::query()->count();
        $recentInquiries = ContactInquiry::query()
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(4)
            ->get(['id', 'name', 'email', 'message', 'status', 'created_at'])
            ->map(static function (ContactInquiry $inquiry): array {
                $singleLine = (string) preg_replace('/\s+/u', ' ', trim($inquiry->message));

                return [
                    'id' => $inquiry->id,
                    'name' => $inquiry->name,
                    'email' => $inquiry->email,
                    'message_excerpt' => Str::limit($singleLine, 100),
                    'status' => $inquiry->status,
                    'created_at' => $inquiry->created_at?->toIso8601String(),
                ];
            })
            ->values()
            ->all();

        return Inertia::render('dashboard', [
            'adminUsersCount' => User::query()->count(),
            'fixedPages' => $this->snapshotService->fixedPagesMetadata(),
            'unpublishedPagesCount' => $unpublishedPagesCount,
            'publishedPagesCount' => $publishedPagesCount,
            'newInquiriesCount' => $newInquiriesCount,
            'totalInquiriesCount' => $totalInquiriesCount,
            'recentInquiries' => $recentInquiries,
        ]);
    }

    public function preview(): Response
    {
        return Inertia::render('admin/preview', [
            'pages' => $this->snapshotService->managedPagesSummary(),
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
            ->map(
                static fn (User $user): array => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'email_verified_at' => $user->email_verified_at?->toIso8601String(),
                    'created_at' => $user->created_at?->toIso8601String(),
                ],
            )
            ->values()
            ->all();

        return Inertia::render('admin/users', [
            'admins' => $admins,
        ]);
    }

    public function seo(): Response
    {
        return Inertia::render('admin/seo', [
            'fixedPages' => $this->snapshotService->fixedPagesMetadata(),
        ]);
    }

    public function settings(): Response
    {
        return Inertia::render('admin/settings');
    }
}
