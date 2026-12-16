<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateContactInquiryStatusRequest;
use App\Models\ContactInquiry;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ContactInquiryController extends Controller
{
    public function index(Request $request): Response
    {
        return $this->renderInbox($request, null);
    }

    public function show(Request $request, ContactInquiry $inquiry): Response
    {
        return $this->renderInbox($request, $inquiry);
    }

    public function markAsRead(ContactInquiry $inquiry): RedirectResponse
    {
        ContactInquiry::query()
            ->whereKey($inquiry->id)
            ->where('status', ContactInquiry::STATUS_NEW)
            ->update([
                'status' => ContactInquiry::STATUS_READ,
                'updated_at' => now(),
            ]);

        return back(303);
    }

    public function updateStatus(
        UpdateContactInquiryStatusRequest $request,
        ContactInquiry $inquiry,
    ): RedirectResponse {
        $nextStatus = (string) $request->validated('status');

        if ($inquiry->status === $nextStatus) {
            return back(303)->with(
                'status',
                __('Inquiry status is already up to date.'),
            );
        }

        $inquiry->update([
            'status' => $nextStatus,
        ]);

        return back(303)->with('status', __('Inquiry status updated.'));
    }

    private function renderInbox(
        Request $request,
        ?ContactInquiry $selectedInquiry,
    ): Response {
        $search = $this->sanitizeSearch($request->query('search'));
        $status = $this->sanitizeStatus($request->query('status'));

        $query = ContactInquiry::query();

        if ($search !== '') {
            $escaped = str_replace(
                ['!', '%', '_'],
                ['!!', '!%', '!_'],
                $search,
            );
            $like = '%'.$escaped.'%';

            $query->where(static function (Builder $searchQuery) use ($like): void {
                $searchQuery
                    ->whereRaw("LOWER(name) LIKE LOWER(?) ESCAPE '!'", [$like])
                    ->orWhereRaw("LOWER(email) LIKE LOWER(?) ESCAPE '!'", [$like])
                    ->orWhereRaw("LOWER(message) LIKE LOWER(?) ESCAPE '!'", [$like]);
            });
        }

        if ($status !== 'all') {
            $query->where('status', $status);
        }

        $paginator = $query
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(12)
            ->withQueryString()
            ->through(
                fn (ContactInquiry $inquiry): array => $this->transformInquiry(
                    $inquiry,
                ),
            );

        return Inertia::render('admin/inquiries', [
            'inquiries' => [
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
                'status' => $status,
            ],
            'stats' => $this->buildStats(),
            'selectedInquiry' => $selectedInquiry instanceof ContactInquiry
                ? $this->transformInquiry($selectedInquiry)
                : null,
        ]);
    }

    /**
     * @return array{
     *     total: int,
     *     new: int,
     *     read: int,
     *     contacted: int,
     *     archived: int
     * }
     */
    private function buildStats(): array
    {
        $counts = ContactInquiry::query()
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $new = (int) ($counts[ContactInquiry::STATUS_NEW] ?? 0);
        $read = (int) ($counts[ContactInquiry::STATUS_READ] ?? 0);
        $contacted = (int) ($counts[ContactInquiry::STATUS_CONTACTED] ?? 0);
        $archived = (int) ($counts[ContactInquiry::STATUS_ARCHIVED] ?? 0);

        return [
            'total' => $new + $read + $contacted + $archived,
            'new' => $new,
            'read' => $read,
            'contacted' => $contacted,
            'archived' => $archived,
        ];
    }

    /**
     * @return array{
     *     id: int,
     *     name: string,
     *     email: string,
     *     message: string,
     *     message_excerpt: string,
     *     status: string,
     *     created_at: string|null,
     *     updated_at: string|null
     * }
     */
    private function transformInquiry(ContactInquiry $inquiry): array
    {
        $singleLine = (string) preg_replace('/\s+/u', ' ', trim($inquiry->message));

        return [
            'id' => $inquiry->id,
            'name' => $inquiry->name,
            'email' => $inquiry->email,
            'message' => $inquiry->message,
            'message_excerpt' => Str::limit($singleLine, 120),
            'status' => $inquiry->status,
            'created_at' => $inquiry->created_at?->toIso8601String(),
            'updated_at' => $inquiry->updated_at?->toIso8601String(),
        ];
    }

    private function sanitizeSearch(mixed $value): string
    {
        if (! is_string($value)) {
            return '';
        }

        return mb_substr(trim($value), 0, 100);
    }

    private function sanitizeStatus(mixed $value): string
    {
        if (
            is_string($value) &&
            in_array($value, ContactInquiry::ALLOWED_STATUSES, true)
        ) {
            return $value;
        }

        return 'all';
    }
}
