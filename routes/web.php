<?php

use App\Http\Controllers\Admin\AdminPageController;
use App\Http\Controllers\LocaleController;
use App\Http\Controllers\PublicPageController;
use Illuminate\Support\Facades\Route;

Route::get('/', [PublicPageController::class, 'home'])->name('home');
Route::get('/about', [PublicPageController::class, 'about'])->name('about');
Route::get('/contact', [PublicPageController::class, 'contact'])->name(
    'contact',
);

Route::post('locale', [LocaleController::class, 'update'])
    ->middleware('throttle:30,1')
    ->name('locale.update');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [AdminPageController::class, 'dashboard'])->name(
        'dashboard',
    );

    Route::prefix('admin')
        ->name('admin.')
        ->group(function () {
            Route::get('pages', [AdminPageController::class, 'pages'])->name(
                'pages.index',
            );
            Route::get('media', [AdminPageController::class, 'media'])->name(
                'media.index',
            );
            Route::get('inquiries', [
                AdminPageController::class,
                'inquiries',
            ])->name('inquiries.index');
            Route::get('preview', [
                AdminPageController::class,
                'preview',
            ])->name('preview.index');
            Route::get('activity', [
                AdminPageController::class,
                'activity',
            ])->name('activity.index');
            Route::get('users', [AdminPageController::class, 'users'])->name(
                'users.index',
            );
            Route::get('seo', [AdminPageController::class, 'seo'])->name(
                'seo.index',
            );
            Route::get('settings', [
                AdminPageController::class,
                'settings',
            ])->name('settings.index');
        });
});

require __DIR__.'/settings.php';
