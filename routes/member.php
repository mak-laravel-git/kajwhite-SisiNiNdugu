<?php

use App\Http\Controllers\Member\AnnouncementController;
use App\Http\Controllers\Member\CampaignController;
use App\Http\Controllers\Member\ChangeRequestController;
use App\Http\Controllers\Member\ClaimController;
use App\Http\Controllers\Member\ContributionController;
use App\Http\Controllers\Member\DashboardController;
use App\Http\Controllers\Member\FamilyController;
use App\Http\Controllers\Member\FamilyPaymentController;
use App\Http\Controllers\Member\FundDistributionController;
use App\Http\Controllers\Member\JoiningFeeController;
use App\Http\Controllers\Member\MembershipController;
use App\Http\Controllers\Member\NextOfKinController;
use App\Http\Controllers\Member\ProfileController;
use App\Http\Controllers\Member\ReapplicationController;
use App\Http\Controllers\Member\ReceiptController;
use App\Http\Controllers\Member\TestimonialController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PortalPageController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Member portal
|--------------------------------------------------------------------------
| Reachable only by accounts whose portal is "member" (the `user` role).
| Admins and super-admins receive a 403 on every URL below.
| UI-only phase: pages render fixture data; detail pages receive the `id` URL
| parameter via PortalPageController.
*/

Route::middleware(['auth', 'portal:member', 'applicant'])
    ->prefix('member')
    ->name('member.')
    ->group(function () {
        Route::get('announcements', [AnnouncementController::class, 'index'])->name('announcements.index');
        Route::get('campaigns', [CampaignController::class, 'index'])->name('campaigns.index');
        Route::get('claims', [ClaimController::class, 'index'])->name('claims.index');
        Route::get('claims/create', [ClaimController::class, 'create'])->name('claims.create');
        Route::post('claims', [ClaimController::class, 'store'])->name('claims.store');
        Route::get('claims/{claim}', [ClaimController::class, 'show'])->name('claims.show');
        Route::post('claims/{claim}/information', [ClaimController::class, 'information'])->name('claims.information');
        Route::get('claims/{claim}/documents/{document}', [ClaimController::class, 'document'])->name('claims.documents.show');
        Route::put('claims/{claim}/payment-details', [ClaimController::class, 'updatePaymentDetail'])->name('claims.payment-details.update');
        Route::get('claims/{claim}/payment-details/qr', [ClaimController::class, 'paymentDetailQr'])->name('claims.payment-details.qr');
        Route::get('claims/{claim}/payments/{obligation}', [FamilyPaymentController::class, 'show'])->name('claims.payments.show');
        Route::post('claims/{claim}/payments/{obligation}/verify', [FamilyPaymentController::class, 'verify'])->name('claims.payments.verify');
        Route::post('claims/{claim}/payments/{obligation}/reject', [FamilyPaymentController::class, 'reject'])->name('claims.payments.reject');
        Route::get('claims/{claim}/payments/{obligation}/proof/{submission}', [FamilyPaymentController::class, 'proof'])->name('claims.payments.proof');
        Route::get('change-requests', [ChangeRequestController::class, 'index'])->name('change-requests.index');
        Route::get('change-requests/create', [ChangeRequestController::class, 'create'])->name('change-requests.create');
        Route::post('change-requests', [ChangeRequestController::class, 'store'])->name('change-requests.store');
        Route::get('contributions', [ContributionController::class, 'index'])->name('contributions');
        Route::get('contributions/{obligation}', [ContributionController::class, 'show'])->name('contributions.show');
        Route::post('contributions/{obligation}', [ContributionController::class, 'submit'])->name('contributions.submit');
        Route::get('contributions/{obligation}/zelle-qr', [ContributionController::class, 'zelleQr'])->name('contributions.zelle-qr');
        Route::get('dashboard', DashboardController::class)->name('dashboard');
        Route::get('distributions', [FundDistributionController::class, 'index'])->name('distributions.index');
        Route::get('family', [FamilyController::class, 'index'])->name('family');
        Route::post('family', [FamilyController::class, 'store'])->name('family.store');
        Route::patch('family/{familyMember}', [FamilyController::class, 'update'])->name('family.update');
        Route::delete('family/{familyMember}', [FamilyController::class, 'destroy'])->name('family.destroy');
        Route::get('joining-fee', [JoiningFeeController::class, 'show'])->name('joining-fee');
        Route::post('joining-fee', [JoiningFeeController::class, 'submit'])->name('joining-fee.submit');
        Route::get('membership', [MembershipController::class, 'show'])->name('membership');
        Route::get('next-of-kin', [NextOfKinController::class, 'edit'])->name('next-of-kin');
        Route::put('next-of-kin', [NextOfKinController::class, 'update'])->name('next-of-kin.update');
        Route::get('notifications', [NotificationController::class, 'index'])->name('notifications');
        Route::post('notifications/read-all', [NotificationController::class, 'readAll'])->name('notifications.read-all');
        Route::post('notifications/{notification}/read', [NotificationController::class, 'read'])->name('notifications.read');
        Route::get('outstanding', [ContributionController::class, 'outstanding'])->name('outstanding');
        Route::get('payment-history', [ContributionController::class, 'paymentHistory'])->name('payment-history');
        Route::get('payments/snn-qr', [ContributionController::class, 'snnQr'])->name('payments.snn-qr');
        Route::get('profile', [ProfileController::class, 'edit'])->name('profile');
        Route::patch('profile', [ProfileController::class, 'update'])->name('profile.update');
        Route::post('profile/avatar', [ProfileController::class, 'updateAvatar'])->name('profile.avatar');
        Route::post('profile/email-change/verify', [ProfileController::class, 'verifyEmailChange'])->name('profile.email-change.verify');
        Route::post('profile/email-change/resend', [ProfileController::class, 'resendEmailChangeCode'])->name('profile.email-change.resend');
        Route::delete('profile/email-change', [ProfileController::class, 'cancelEmailChange'])->name('profile.email-change.cancel');
        Route::get('reapply', [ReapplicationController::class, 'create'])->name('reapply');
        Route::post('reapply', [ReapplicationController::class, 'store'])->name('reapply.store');
        Route::get('receipts', [ReceiptController::class, 'index'])->name('receipts.index');
        Route::get('testimonials', [TestimonialController::class, 'index'])->name('testimonials.index');
        Route::get('testimonials/create', [TestimonialController::class, 'create'])->name('testimonials.create');
        Route::post('testimonials', [TestimonialController::class, 'store'])->name('testimonials.store');
        Route::get('testimonials/{testimonial}/edit', [TestimonialController::class, 'edit'])->name('testimonials.edit');
        Route::put('testimonials/{testimonial}', [TestimonialController::class, 'update'])->name('testimonials.update');
        Route::delete('testimonials/{testimonial}', [TestimonialController::class, 'destroy'])->name('testimonials.destroy');
        Route::get('announcements/{announcement}', [AnnouncementController::class, 'show'])->name('announcements.show');
        Route::get('campaigns/{campaign}', [CampaignController::class, 'show'])->name('campaigns.show');
        Route::get('distributions/{distribution}', [FundDistributionController::class, 'show'])->name('distributions.show');
        Route::get('receipts/{receipt}', [ReceiptController::class, 'show'])->name('receipts.show');
    });
