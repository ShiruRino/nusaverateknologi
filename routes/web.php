<?php

use App\Http\Controllers\Admin\AdminPageController;
use App\Http\Controllers\Admin\ContactInquiryController;
use App\Http\Controllers\Admin\MediaLibraryController;
use App\Http\Controllers\Admin\PageManagementController;
use App\Http\Controllers\LocaleController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\PublicPageController;
use App\Models\ContentDocument;
use Illuminate\Support\Facades\Route;

Route::get('/', [PublicPageController::class, 'home'])->name('home');
Route::get('/about', [PublicPageController::class, 'about'])->name('about');
Route::get('/contact', [PublicPageController::class, 'contact'])->name(
    'contact',
);
Route::post('/contact', [PublicPageController::class, 'storeContact'])
    ->middleware('throttle:contact-inquiry')
    ->name('contact.store');

Route::get('/media/{media}', [MediaController::class, 'show'])
    ->whereNumber('media')
    ->name('media.show');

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
            Route::get('pages', [
                PageManagementController::class,
                'index',
            ])->name('pages.index');
            Route::get('pages/{key}/edit', [
                PageManagementController::class,
                'edit',
            ])
                ->whereIn('key', ContentDocument::PAGE_KEYS)
                ->name('pages.edit');
            Route::put('pages/{key}/draft', [
                PageManagementController::class,
                'updateDraft',
            ])
                ->whereIn('key', ContentDocument::PAGE_KEYS)
                ->name('pages.draft.update');
            Route::get('pages/{key}/preview', [
                PageManagementController::class,
                'preview',
            ])
                ->whereIn('key', ContentDocument::PAGE_KEYS)
                ->name('pages.preview');
            Route::post('pages/{key}/publish', [
                PageManagementController::class,
                'publish',
            ])
                ->whereIn('key', ContentDocument::PAGE_KEYS)
                ->name('pages.publish');
            Route::post('pages/{key}/discard', [
                PageManagementController::class,
                'discard',
            ])
                ->whereIn('key', ContentDocument::PAGE_KEYS)
                ->name('pages.discard');
            Route::get('media', [MediaLibraryController::class, 'index'])->name(
                'media.index',
            );
            Route::get('media/picker', [
                MediaLibraryController::class,
                'picker',
            ])->name('media.picker');
            Route::post('media', [
                MediaLibraryController::class,
                'store',
            ])->name('media.store');
            Route::patch('media/{media}', [
                MediaLibraryController::class,
                'update',
            ])
                ->whereNumber('media')
                ->name('media.update');
            Route::delete('media/{media}', [
                MediaLibraryController::class,
                'destroy',
            ])
                ->whereNumber('media')
                ->name('media.destroy');
            Route::get('inquiries', [
                ContactInquiryController::class,
                'index',
            ])->name('inquiries.index');
            Route::get('inquiries/{inquiry}', [
                ContactInquiryController::class,
                'show',
            ])
                ->whereNumber('inquiry')
                ->name('inquiries.show');
            Route::post('inquiries/{inquiry}/read', [
                ContactInquiryController::class,
                'markAsRead',
            ])
                ->whereNumber('inquiry')
                ->name('inquiries.read');
            Route::patch('inquiries/{inquiry}/status', [
                ContactInquiryController::class,
                'updateStatus',
            ])
                ->whereNumber('inquiry')
                ->name('inquiries.status.update');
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
