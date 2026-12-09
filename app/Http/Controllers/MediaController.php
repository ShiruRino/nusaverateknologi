<?php

namespace App\Http\Controllers;

use App\Models\Media;
use App\Services\MediaService;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class MediaController extends Controller
{
    public function show(Request $request, Media $media): Response
    {
        $user = $request->user();
        $isAuthorizedAdmin = $user !== null && $user->hasVerifiedEmail();
        $isPublished = $media->isPublished();

        if (! $isPublished && ! $isAuthorizedAdmin) {
            abort(404);
        }

        if (
            ! in_array($media->disk, Media::ALLOWED_DISKS, true)
            || ! in_array($media->mime_type, Media::ALLOWED_MIME_TYPES, true)
            || ! MediaService::isSafeRelativePath($media->path)
        ) {
            abort(404);
        }

        $disk = Storage::disk($media->disk);

        if (! $disk->exists($media->path)) {
            abort(404);
        }

        $safeFilename = $this->safeHeaderFilename($media->original_name, $media->mime_type);

        $headers = [
            'Content-Type' => $media->mime_type,
            'Content-Disposition' => sprintf('inline; filename="%s"', $safeFilename),
            'X-Content-Type-Options' => 'nosniff',
            'Vary' => 'Cookie',
        ];

        if ($media->mime_type === 'image/svg+xml') {
            $headers['Content-Security-Policy'] = "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox";
        }

        if ($isPublished) {
            $etag = sprintf(
                '"%s"',
                sha1(implode('|', [
                    (string) $media->id,
                    $media->path,
                    (string) $media->size,
                    (string) ($media->updated_at?->getTimestamp() ?? 0),
                ])),
            );

            $headers['Cache-Control'] = 'private, no-cache, must-revalidate';
            $headers['ETag'] = $etag;

            if ($this->matchesIfNoneMatch($request, $etag)) {
                return new HttpResponse('', 304, $headers);
            }
        } else {
            $headers['Cache-Control'] = 'private, no-store, max-age=0';
            $headers['Pragma'] = 'no-cache';
        }

        $response = $disk->response($media->path, $safeFilename, $headers, 'inline');

        foreach ($headers as $name => $value) {
            $response->headers->set($name, $value);
        }

        return $response;
    }

    private function matchesIfNoneMatch(Request $request, string $etag): bool
    {
        $header = $request->headers->get('If-None-Match');

        if (! is_string($header) || trim($header) === '') {
            return false;
        }

        foreach (explode(',', $header) as $candidate) {
            $normalized = trim($candidate);

            if ($normalized === '*') {
                return true;
            }

            if (str_starts_with($normalized, 'W/')) {
                $normalized = substr($normalized, 2);
            }

            if ($normalized === $etag) {
                return true;
            }
        }

        return false;
    }

    private function safeHeaderFilename(string $originalName, string $mimeType): string
    {
        $extension = match ($mimeType) {
            'image/png' => 'png',
            'image/jpeg' => 'jpg',
            'image/webp' => 'webp',
            'image/svg+xml' => 'svg',
            default => 'bin',
        };

        $ascii = preg_replace('/[^A-Za-z0-9._-]+/', '-', basename($originalName)) ?? '';
        $ascii = trim($ascii, '.-');

        if ($ascii === '') {
            return sprintf('media.%s', $extension);
        }

        return $ascii;
    }
}
