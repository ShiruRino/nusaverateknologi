<?php

namespace App\Http\Controllers;

use App\Models\ContentDocument;
use App\Services\PageContentSnapshotService;
use Inertia\Inertia;
use Inertia\Response;

class PublicPageController extends Controller
{
    public function __construct(
        private readonly PageContentSnapshotService $snapshotService,
    ) {}

    public function home(): Response
    {
        return $this->renderPublicPage(
            ContentDocument::KEY_HOME,
            'public/home',
        );
    }

    public function about(): Response
    {
        return $this->renderPublicPage(
            ContentDocument::KEY_ABOUT,
            'public/about',
        );
    }

    public function contact(): Response
    {
        return $this->renderPublicPage(
            ContentDocument::KEY_CONTACT,
            'public/contact',
        );
    }

    private function renderPublicPage(
        string $pageKey,
        string $component,
    ): Response {
        $bundle = $this->snapshotService->buildPublishedPublicData($pageKey);

        return Inertia::render($component, [
            'siteSettings' => $bundle['siteSettings'],
            'page' => $bundle['page'],
            'isPreview' => false,
        ]);
    }
}
