<?php

namespace App\Http\Controllers\Admin;

use App\Exceptions\MediaInUseException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreMediaRequest;
use App\Http\Requests\Admin\UpdateMediaRequest;
use App\Models\ContentSnapshot;
use App\Models\Media;
use App\Services\MediaService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class MediaLibraryController extends Controller
{
    /**
     * @var array<string, string>
     */
    private const array TYPE_FILTER_MAP = [
        'png' => 'image/png',
        'jpeg' => 'image/jpeg',
        'webp' => 'image/webp',
        'svg' => 'image/svg+xml',
    ];

    /**
     * @var list<string>
     */
    private const array USAGE_FILTERS = [
        'all',
        'used',
        'unused',
        'published',
        'draft_only',
    ];

    public function __construct(
        private readonly MediaService $mediaService,
    ) {}

    public function index(Request $request): Response
    {
        $search = $this->sanitizeSearch($request->query('search'));
        $type = $this->sanitizeType($request->query('type'));
        $usage = $this->sanitizeUsage($request->query('usage'));

        $query = Media::query()
            ->with([
                'snapshots:id,document_id,state',
                'snapshots.document:id,key,type',
            ]);

        $this->applyFilters($query, $search, $type, $usage);

        $paginator = $query
            ->orderByDesc('id')
            ->paginate(12)
            ->withQueryString()
            ->through(fn (Media $media): array => $this->transformMedia($media));

        $totalCount = Media::query()->count();
        $usedCount = Media::query()->whereHas('snapshots')->count();
        $publishedCount = Media::query()
            ->whereHas('snapshots', static function (Builder $snapshotQuery): void {
                $snapshotQuery->where('state', ContentSnapshot::STATE_PUBLISHED);
            })
            ->count();

        return Inertia::render('admin/media', [
            'media' => [
                'data' => $paginator->items(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
                'prev_page_url' => $paginator->previousPageUrl(),
                'next_page_url' => $paginator->nextPageUrl(),
            ],
            'filters' => [
                'search' => $search,
                'type' => $type,
                'usage' => $usage,
            ],
            'stats' => [
                'total' => $totalCount,
                'used' => $usedCount,
                'unused' => max(0, $totalCount - $usedCount),
                'published' => $publishedCount,
            ],
            'constraints' => [
                'max_upload_kb' => Media::MAX_UPLOAD_KB,
                'allowed_mime_types' => Media::ALLOWED_MIME_TYPES,
            ],
        ]);
    }

    public function picker(Request $request): JsonResponse
    {
        $search = $this->sanitizeSearch($request->query('search'));
        $type = $this->sanitizeType($request->query('type'));

        $query = Media::query()
            ->with(['snapshots:id,document_id,state']);

        $this->applyFilters($query, $search, $type, 'all');

        $paginator = $query
            ->orderByDesc('id')
            ->paginate(12);

        $items = array_map(
            static function (Media $media): array {
                $snapshots = $media->snapshots;
                $isPublished = $snapshots->contains(
                    static fn (ContentSnapshot $snapshot): bool => $snapshot->state === ContentSnapshot::STATE_PUBLISHED,
                );

                return [
                    'id' => $media->id,
                    'original_name' => $media->original_name,
                    'mime_type' => $media->mime_type,
                    'size' => $media->size,
                    'alt_text' => $media->alt_text,
                    'url' => route('media.show', $media, false),
                    'is_used' => $snapshots->isNotEmpty(),
                    'is_published' => $isPublished,
                ];
            },
            $paginator->items(),
        );

        return response()->json([
            'data' => $items,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function store(StoreMediaRequest $request): RedirectResponse
    {
        $file = $request->file('file');

        if (! $file instanceof UploadedFile) {
            throw ValidationException::withMessages([
                'file' => __('The uploaded file could not be processed.'),
            ]);
        }

        try {
            $this->mediaService->store(
                $file,
                $request->string('alt_text')->toString(),
            );
        } catch (ValidationException $exception) {
            throw $exception;
        } catch (Throwable $exception) {
            Log::error('Unexpected failure while storing media upload.', [
                'error' => $exception->getMessage(),
            ]);

            $message = __('Failed to store the uploaded media file. Please try again.');

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $message,
            ]);

            return back()->withErrors(['file' => $message]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Media uploaded successfully.'),
        ]);

        return to_route('admin.media.index');
    }

    public function update(UpdateMediaRequest $request, Media $media): RedirectResponse
    {
        $media->update([
            'alt_text' => $request->string('alt_text')->toString(),
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Media alt text updated.'),
        ]);

        return back();
    }

    public function destroy(Request $request, Media $media): RedirectResponse|JsonResponse
    {
        try {
            $this->mediaService->delete($media);
        } catch (MediaInUseException $exception) {
            if ($request->expectsJson() && ! $request->header('X-Inertia')) {
                return response()->json([
                    'message' => $exception->getMessage(),
                    'usages' => $exception->usages,
                ], 409);
            }

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withErrors([
                'media' => $exception->getMessage(),
            ]);
        }

        if ($request->expectsJson() && ! $request->header('X-Inertia')) {
            return response()->json([
                'message' => __('Media deleted successfully.'),
            ]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Media deleted successfully.'),
        ]);

        return back();
    }

    /**
     * @param  Builder<Media>  $query
     */
    private function applyFilters(Builder $query, string $search, string $type, string $usage): void
    {
        if ($search !== '') {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search);
            $like = '%'.$escaped.'%';

            $query->where(static function (Builder $searchQuery) use ($like): void {
                $searchQuery
                    ->where('original_name', 'like', $like)
                    ->orWhere('alt_text', 'like', $like);
            });
        }

        if ($type !== 'all' && isset(self::TYPE_FILTER_MAP[$type])) {
            $query->where('mime_type', self::TYPE_FILTER_MAP[$type]);
        }

        match ($usage) {
            'used' => $query->whereHas('snapshots'),
            'unused' => $query->whereDoesntHave('snapshots'),
            'published' => $query->whereHas('snapshots', static function (Builder $snapshotQuery): void {
                $snapshotQuery->where('state', ContentSnapshot::STATE_PUBLISHED);
            }),
            'draft_only' => $query
                ->whereHas('snapshots', static function (Builder $snapshotQuery): void {
                    $snapshotQuery->where('state', ContentSnapshot::STATE_DRAFT);
                })
                ->whereDoesntHave('snapshots', static function (Builder $snapshotQuery): void {
                    $snapshotQuery->where('state', ContentSnapshot::STATE_PUBLISHED);
                }),
            default => null,
        };
    }

    /**
     * @return array{
     *     id: int,
     *     original_name: string,
     *     mime_type: string,
     *     size: int,
     *     alt_text: string,
     *     url: string,
     *     created_at: string|null,
     *     updated_at: string|null,
     *     usage_count: int,
     *     is_used: bool,
     *     is_published: bool,
     *     is_draft_only: bool,
     *     usages: list<array{document_key: string, state: string}>
     * }
     */
    private function transformMedia(Media $media): array
    {
        /** @var list<array{document_key: string, state: string}> $usages */
        $usages = $media->snapshots
            ->map(static fn (ContentSnapshot $snapshot): array => [
                'document_key' => $snapshot->document !== null ? $snapshot->document->key : 'unknown',
                'state' => $snapshot->state,
            ])
            ->sortBy([
                ['document_key', 'asc'],
                ['state', 'asc'],
            ])
            ->values()
            ->all();

        $isPublished = false;
        $hasDraft = false;

        foreach ($usages as $usageItem) {
            if ($usageItem['state'] === ContentSnapshot::STATE_PUBLISHED) {
                $isPublished = true;
            } elseif ($usageItem['state'] === ContentSnapshot::STATE_DRAFT) {
                $hasDraft = true;
            }
        }

        return [
            'id' => $media->id,
            'original_name' => $media->original_name,
            'mime_type' => $media->mime_type,
            'size' => $media->size,
            'alt_text' => $media->alt_text,
            'url' => route('media.show', $media, false),
            'created_at' => $media->created_at?->toIso8601String(),
            'updated_at' => $media->updated_at?->toIso8601String(),
            'usage_count' => count($usages),
            'is_used' => $usages !== [],
            'is_published' => $isPublished,
            'is_draft_only' => $hasDraft && ! $isPublished,
            'usages' => $usages,
        ];
    }

    private function sanitizeSearch(mixed $value): string
    {
        if (! is_string($value)) {
            return '';
        }

        return mb_substr(trim($value), 0, 100);
    }

    private function sanitizeType(mixed $value): string
    {
        if (is_string($value) && array_key_exists($value, self::TYPE_FILTER_MAP)) {
            return $value;
        }

        return 'all';
    }

    private function sanitizeUsage(mixed $value): string
    {
        if (is_string($value) && in_array($value, self::USAGE_FILTERS, true)) {
            return $value;
        }

        return 'all';
    }
}
