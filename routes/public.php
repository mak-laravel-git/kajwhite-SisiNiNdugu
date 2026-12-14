<?php

use App\Http\Controllers\HomeController;
use App\Http\Controllers\PortalPageController;
use App\Http\Controllers\PublicAnnouncementController;
use App\Http\Controllers\PublicCampaignController;
use App\Http\Controllers\PublicContactController;
use App\Http\Controllers\PublicTestimonialController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public website
|--------------------------------------------------------------------------
| Open to everyone (guests and signed-in users). Login / registration /
| password reset keep their existing Fortify routes.
*/

Route::get('/', HomeController::class)->name('home');

Route::inertia('about', 'public/about')->name('public.about');
Route::inertia('activate-account', 'public/activate-account')->name('public.activate-account');
Route::get('announcements', [PublicAnnouncementController::class, 'index'])->name('public.announcements.index');
Route::inertia('application-status', 'public/application-status')->name('public.application-status');
Route::get('campaigns', [PublicCampaignController::class, 'index'])->name('public.campaigns.index');
Route::get('contact', [PublicContactController::class, 'create'])->name('public.contact');
Route::post('contact', [PublicContactController::class, 'store'])->name('public.contact.store');
Route::inertia('faq', 'public/faq')->name('public.faq');
Route::inertia('membership', 'public/membership')->name('public.membership');
Route::inertia('privacy-policy', 'public/privacy-policy')->name('public.privacy-policy');
Route::inertia('registration-success', 'public/registration-success')->name('public.registration-success');
Route::inertia('terms-and-conditions', 'public/terms-and-conditions')->name('public.terms-and-conditions');
Route::get('testimonials', [PublicTestimonialController::class, 'index'])->name('public.testimonials');
Route::inertia('verify-email', 'public/verify-email')->name('public.verify-email');
Route::get('about/founders/{id}', PortalPageController::class)->defaults('component', 'public/founders/show')->name('public.founders.show');
Route::get('announcements/{announcement}', [PublicAnnouncementController::class, 'show'])->name('public.announcements.show');
Route::get('announcements/{announcement}/photo', [PublicAnnouncementController::class, 'photo'])->name('public.announcements.photo');
Route::get('campaigns/{campaign}', [PublicCampaignController::class, 'show'])->name('public.campaigns.show');
