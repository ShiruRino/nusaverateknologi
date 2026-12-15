<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\DiscardPageDraftRequest;
use App\Http\Requests\Admin\PublishPageDraftRequest;
use App\Http\Requests\Admin\UpdatePageDraftRequest;
use App\Models\ContentDocument;
use App\Models\ContentSnapshot;
use App\Services\PageContentSnapshotService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class PageManagementController extends Controller
{
    public function __construct(
        private readonly PageContentSnapshotService $snapshotService,
    ) {}

    public function index(): Response
    {
        return Inertia::render('admin/pages', [
            'pages' => $this->snapshotService->managedPagesSummary(),
        ]);
    }

    public function edit(string $key): Response
    {
        abort_unless($this->snapshotService->isManageablePageKey($key), 404);

        $metadata = $this->snapshotService->pageMetadata($key);
        abort_if($metadata === null, 404);

        $document = ContentDocument::query()
            ->where('key', $key)
            ->where('type', ContentDocument::TYPE_PAGE)
            ->with([
                'draftSnapshot.updater:id,name',
                'publishedSnapshot.updater:id,name',
            ])
            ->first();

        $draft = $document?->draftSnapshot;
        $published = $document?->publishedSnapshot;

        $draftContent =
            $draft !== null
                ? $this->normalizeReadOnlyContent($draft->content)
                : null;

        $mediaReferences =
            $draft !== null
                ? $this->snapshotService->resolveMediaReferences(
                    $draft->content,
                )
                : [];

        $publishedCounts = $this->snapshotService->countSections(
            $published?->content,
        );

        return Inertia::render('admin/pages/edit', [
            'page' => [
                ...$metadata,
                'has_document' => $document !== null,
                'has_draft' => $draft !== null,
                'is_published' => $published !== null,
                'has_unpublished_changes' => $this->snapshotService->hasUnpublishedChanges(
                    $draft,
                    $published,
                ),
                'lifecycle_token' => $draft !== null
                    ? $this->snapshotService->computeLifecycleToken(
                        $draft,
                        $published,
                    )
                    : null,
            ],
            'draft' => $draft !== null && $draftContent !== null
                    ? [
                        'id' => $draft->id,
                        'state' => ContentSnapshot::STATE_DRAFT,
                        'concurrency_token' => $this->snapshotService->computeConcurrencyToken(
                            $draft,
                        ),
                        'updated_at' => $draft->updated_at?->toIso8601String(),
                        'updated_by' => $draft->updater?->name,
                        'content' => $draftContent,
                    ]
                    : null,
            'published' => $published !== null
                    ? [
                        'id' => $published->id,
                        'state' => ContentSnapshot::STATE_PUBLISHED,
                        'published_at' => $published->published_at?->toIso8601String(),
                        'updated_at' => $published->updated_at?->toIso8601String(),
                        'updated_by' => $published->updater?->name,
                        'section_count' => $publishedCounts['total'],
                        'visible_section_count' => $publishedCounts['visible'],
                    ]
                    : null,
            'mediaReferences' => (object) $mediaReferences,
        ]);
    }

    public function preview(Request $request, string $key): HttpResponse
    {
        $previewData = $this->snapshotService->buildPrivatePreviewData($key);
        $draft = $previewData['draft'];

        $component = match ($key) {
            ContentDocument::KEY_HOME => 'public/home',
            ContentDocument::KEY_ABOUT => 'public/about',
            ContentDocument::KEY_CONTACT => 'public/contact',
            default => abort(404),
        };

        $response = Inertia::render($component, [
            'page' => $previewData['page'],
            'siteSettings' => $previewData['siteSettings'],
            'isPreview' => true,
            'previewMeta' => [
                'pageKey' => $key,
                'pageTitle' => $previewData['metadata']['title'],
                'editUrl' => route('admin.pages.edit', $key, false),
                'pagesUrl' => route('admin.pages.index', [], false),
                'draftUpdatedAt' => $draft->updated_at?->toIso8601String(),
                'draftUpdatedBy' => $draft->updater?->name,
                'previewRoutes' => [
                    ContentDocument::KEY_HOME => route(
                        'admin.pages.preview',
                        ContentDocument::KEY_HOME,
                        false,
                    ),
                    ContentDocument::KEY_ABOUT => route(
                        'admin.pages.preview',
                        ContentDocument::KEY_ABOUT,
                        false,
                    ),
                    ContentDocument::KEY_CONTACT => route(
                        'admin.pages.preview',
                        ContentDocument::KEY_CONTACT,
                        false,
                    ),
                ],
            ],
        ])->toResponse($request);

        $response->headers->set(
            'Cache-Control',
            'private, no-store, max-age=0',
        );
        $response->headers->set('Pragma', 'no-cache');
        $response->headers->set('X-Robots-Tag', 'noindex, nofollow');
        $response->headers->set('Vary', 'Cookie');

        return $response;
    }

    public function updateDraft(
        UpdatePageDraftRequest $request,
        string $key,
    ): RedirectResponse {
        abort_unless($this->snapshotService->isManageablePageKey($key), 404);

        $user = $request->user();
        abort_if($user === null, 403);

        /** @var string $concurrencyToken */
        $concurrencyToken = $request->validated('concurrency_token');
        /** @var array<array-key, mixed> $content */
        $content = $request->validated('content');

        $this->snapshotService->saveDraft(
            $key,
            $content,
            $concurrencyToken,
            $user,
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Draft changes saved.'),
        ]);

        return to_route('admin.pages.edit', $key);
    }

    public function publish(
        PublishPageDraftRequest $request,
        string $key,
    ): RedirectResponse {
        abort_unless($this->snapshotService->isManageablePageKey($key), 404);

        $user = $request->user();
        abort_if($user === null, 403);

        /** @var string $concurrencyToken */
        $concurrencyToken = $request->validated('concurrency_token');
        /** @var string $lifecycleToken */
        $lifecycleToken = $request->validated('lifecycle_token');

        $result = $this->snapshotService->publishDraft(
            $key,
            $concurrencyToken,
            $lifecycleToken,
            $user,
        );

        Inertia::flash('toast', [
            'type' => $result['published_changed'] ? 'success' : 'info',
            'message' => $result['published_changed']
                ? __('Draft published to the published snapshot.')
                : __('Published snapshot is already up to date with the current draft.'),
        ]);

        return to_route('admin.pages.edit', $key);
    }

    public function discard(
        DiscardPageDraftRequest $request,
        string $key,
    ): RedirectResponse {
        abort_unless($this->snapshotService->isManageablePageKey($key), 404);

        $user = $request->user();
        abort_if($user === null, 403);

        /** @var string $concurrencyToken */
        $concurrencyToken = $request->validated('concurrency_token');
        /** @var string $lifecycleToken */
        $lifecycleToken = $request->validated('lifecycle_token');

        $result = $this->snapshotService->discardDraft(
            $key,
            $concurrencyToken,
            $lifecycleToken,
            $user,
        );

        Inertia::flash('toast', [
            'type' => $result['draft_changed'] ? 'success' : 'info',
            'message' => $result['draft_changed']
                ? __('Draft reverted to the last published snapshot.')
                : __('Draft already matches the last published snapshot.'),
        ]);

        return to_route('admin.pages.edit', $key);
    }

    /**
     * Normalize top-level envelope shape defensively for read-only editor inspection.
     *
     * @param  array<string, mixed>  $content
     * @return array{
     *     schema_version: int,
     *     seo: array{title: string, description: string},
     *     page_subtitle: string,
     *     sections: list<array<string, mixed>>
     * }
     */
    private function normalizeReadOnlyContent(array $content): array
    {
        $rawSeo = is_array($content['seo'] ?? null) ? $content['seo'] : [];
        $rawSections = is_array($content['sections'] ?? null)
            ? $content['sections']
            : [];

        $sections = [];

        foreach ($rawSections as $section) {
            if (! is_array($section)) {
                continue;
            }

            $sections[] = [
                'id' => is_string($section['id'] ?? null) ? $section['id'] : '',
                'type' => is_string($section['type'] ?? null)
                    ? $section['type']
                    : 'unknown',
                'layout' => is_string($section['layout'] ?? null)
                    ? $section['layout']
                    : '',
                'is_visible' => (bool) ($section['is_visible'] ?? false),
                'data' => is_array($section['data'] ?? null)
                    ? $section['data']
                    : [],
            ];
        }

        return [
            'schema_version' => is_numeric($content['schema_version'] ?? null)
                ? (int) $content['schema_version']
                : 1,
            'seo' => [
                'title' => is_string($rawSeo['title'] ?? null)
                    ? $rawSeo['title']
                    : '',
                'description' => is_string($rawSeo['description'] ?? null)
                    ? $rawSeo['description']
                    : '',
            ],
            'page_subtitle' => is_string($content['page_subtitle'] ?? null)
                ? $content['page_subtitle']
                : '',
            'sections' => $sections,
        ];
    }
}
