<?php

use App\Http\Controllers\HomeController;
use App\Http\Controllers\PublicAnnouncementController;
use App\Http\Controllers\PublicCampaignController;
use App\Http\Controllers\PublicContactController;
use App\Http\Controllers\PublicFaqController;
use App\Http\Controllers\PublicTeamController;
use App\Http\Controllers\PublicTestimonialController;
use App\Http\Controllers\SiteLogoController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public website
|--------------------------------------------------------------------------
| Open to everyone (guests and signed-in users). Login / registration /
| password reset keep their existing Fortify routes.
*/

Route::get('/', HomeController::class)->name('home');

Route::get('site-logo', SiteLogoController::class)->name('public.site-logo');
Route::get('about', [PublicTeamController::class, 'about'])->name('public.about');
Route::get('announcements', [PublicAnnouncementController::class, 'index'])->name('public.announcements.index');
Route::get('campaigns', [PublicCampaignController::class, 'index'])->name('public.campaigns.index');
Route::get('contact', [PublicContactController::class, 'create'])->name('public.contact');
Route::post('contact', [PublicContactController::class, 'store'])->name('public.contact.store');
Route::get('faq', [PublicFaqController::class, 'index'])->name('public.faq');
Route::inertia('membership', 'public/membership')->name('public.membership');
Route::inertia('privacy-policy', 'public/privacy-policy')->name('public.privacy-policy');
Route::inertia('terms-and-conditions', 'public/terms-and-conditions')->name('public.terms-and-conditions');
Route::get('testimonials', [PublicTestimonialController::class, 'index'])->name('public.testimonials');
Route::get('about/founders/{member}', [PublicTeamController::class, 'show'])->name('public.founders.show');
Route::get('about/team/{member}/photo', [PublicTeamController::class, 'photo'])->name('public.team.photo');
Route::get('announcements/{announcement}', [PublicAnnouncementController::class, 'show'])->name('public.announcements.show');
Route::get('announcements/{announcement}/photo', [PublicAnnouncementController::class, 'photo'])->name('public.announcements.photo');
Route::get('campaigns/{campaign}', [PublicCampaignController::class, 'show'])->name('public.campaigns.show');
