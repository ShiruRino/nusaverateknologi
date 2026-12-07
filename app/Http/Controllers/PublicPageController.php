<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class PublicPageController extends Controller
{
    public function home(): Response
    {
        return Inertia::render('public/home', [
            'isPreview' => false,
        ]);
    }

    public function about(): Response
    {
        return Inertia::render('public/about', [
            'isPreview' => false,
        ]);
    }

    public function contact(): Response
    {
        return Inertia::render('public/contact', [
            'isPreview' => false,
        ]);
    }
}
