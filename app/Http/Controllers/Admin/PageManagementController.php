<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdatePageDraftRequest;
use App\Models\ContentDocument;
use App\Models\ContentSnapshot;
use App\Services\PageContentSnapshotService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class PageManagementController extends Controller
{
    public function __construct(
        private readonly PageContentSnapshotService $snapshotService,
    ) {}

    public function index(): Response
    {
        $documentsByKey = ContentDocument::query()
            ->where('type', ContentDocument::TYPE_PAGE)
            ->whereIn('key', ContentDocument::PAGE_KEYS)
            ->with([
                'draftSnapshot.updater:id,name',
                'publishedSnapshot.updater:id,name',
            ])
            ->get()
            ->keyBy('key');

        $pages = [];

        foreach ($this->snapshotService->fixedPagesMetadata() as $metadata) {
            /** @var ContentDocument|null $document */
            $document = $documentsByKey->get($metadata['key']);
            $draft = $document?->draftSnapshot;
            $published = $document?->publishedSnapshot;

            $draftCounts = $this->snapshotService->countSections(
                $draft?->content,
            );
            $publishedCounts = $this->snapshotService->countSections(
                $published?->content,
            );

            $pages[] = [
                'key' => $metadata['key'],
                'title' => $metadata['title'],
                'path' => $metadata['path'],
                'essential_section' => $metadata['essential_section'],
                'summary' => $metadata['summary'],
                'has_document' => $document !== null,
                'has_draft' => $draft !== null,
                'is_published' => $published !== null,
                'has_unpublished_changes' => $this->snapshotService->hasUnpublishedChanges(
                    $draft,
                    $published,
                ),
                'draft_section_count' => $draftCounts['total'],
                'draft_visible_section_count' => $draftCounts['visible'],
                'published_section_count' => $publishedCounts['total'],
                'draft_updated_at' => $draft?->updated_at?->toIso8601String(),
                'draft_updated_by' => $draft?->updater?->name,
                'published_at' => $published?->published_at?->toIso8601String(),
                'published_updated_at' => $published?->updated_at?->toIso8601String(),
            ];
        }

        return Inertia::render('admin/pages', [
            'pages' => $pages,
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
