<?php

use App\Http\Controllers\Admin\AnnouncementController;
use App\Http\Controllers\Admin\ApplicationController;
use App\Http\Controllers\Admin\CampaignController;
use App\Http\Controllers\Admin\ChangeRequestController;
use App\Http\Controllers\Admin\ClaimController;
use App\Http\Controllers\Admin\ContactMessageController;
use App\Http\Controllers\Admin\ContributionController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\EmailNotificationController;
use App\Http\Controllers\Admin\FamilyMemberController;
use App\Http\Controllers\Admin\FaqController;
use App\Http\Controllers\Admin\FundDistributionController;
use App\Http\Controllers\Admin\JoiningFeeController;
use App\Http\Controllers\Admin\MemberController;
use App\Http\Controllers\Admin\MemberImportController;
use App\Http\Controllers\Admin\MembershipEligibilityController;
use App\Http\Controllers\Admin\OutstandingContributionController;
use App\Http\Controllers\Admin\OutstandingReportController;
use App\Http\Controllers\Admin\PaymentVerificationController;
use App\Http\Controllers\Admin\ReceiptController;
use App\Http\Controllers\Admin\ReportController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\Admin\SmsLogController;
use App\Http\Controllers\Admin\TeamMemberController;
use App\Http\Controllers\Admin\TestimonialController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PortalPageController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Admin portal
|--------------------------------------------------------------------------
| Reachable only by accounts whose portal is "admin" (`admin` / `super-admin`).
| Members receive a 403 on every URL below.
| UI-only phase: pages render fixture data; detail pages receive the `id` URL
| parameter via PortalPageController.
*/

Route::middleware(['auth', 'verified', 'portal:admin'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('administrative-fees', [FundDistributionController::class, 'administrativeFees'])->name('administrative-fees');
        Route::get('announcements', [AnnouncementController::class, 'index'])->name('announcements.index');
        Route::get('announcements/create', [AnnouncementController::class, 'create'])->name('announcements.create');
        Route::post('announcements', [AnnouncementController::class, 'store'])->name('announcements.store');
        Route::get('applications', [ApplicationController::class, 'index'])->name('applications.index');
        Route::post('applications/{application}/verify-fee', [ApplicationController::class, 'verifyJoiningFee'])->name('applications.verify-fee');
        Route::post('applications/{application}/reject-fee', [ApplicationController::class, 'rejectJoiningFee'])->name('applications.reject-fee');
        Route::get('applications/{application}/joining-fee-proof/{submission}', [ApplicationController::class, 'joiningFeeProof'])->name('applications.joining-fee-proof');
        Route::get('campaigns', [CampaignController::class, 'index'])->name('campaigns.index');
        Route::get('campaigns/create', [CampaignController::class, 'create'])->name('campaigns.create');
        Route::post('campaigns', [CampaignController::class, 'store'])->name('campaigns.store');
        Route::post('campaigns/{campaign}/publish', [CampaignController::class, 'publish'])->name('campaigns.publish');
        Route::post('campaigns/{campaign}/close', [CampaignController::class, 'close'])->name('campaigns.close');
        Route::get('change-requests', [ChangeRequestController::class, 'index'])->name('change-requests.index');
        Route::get('claims', [ClaimController::class, 'index'])->name('claims.index');
        Route::get('claims/create', [ClaimController::class, 'create'])->name('claims.create');
        Route::post('claims', [ClaimController::class, 'store'])->name('claims.store');
        Route::get('claims/{claim}', [ClaimController::class, 'show'])->name('claims.show');
        Route::post('claims/{claim}/approve', [ClaimController::class, 'approve'])->name('claims.approve');
        Route::post('claims/{claim}/reject', [ClaimController::class, 'reject'])->name('claims.reject');
        Route::post('claims/{claim}/request-info', [ClaimController::class, 'requestInfo'])->name('claims.request-info');
        Route::get('claims/{claim}/documents/{document}', [ClaimController::class, 'document'])->name('claims.documents.show');
        Route::put('claims/{claim}/payment-details', [ClaimController::class, 'updatePaymentDetail'])->name('claims.payment-details.update');
        Route::post('claims/{claim}/payment-details/verify', [ClaimController::class, 'verifyPaymentDetail'])->name('claims.payment-details.verify');
        Route::get('claims/{claim}/payment-details/qr', [ClaimController::class, 'paymentDetailQr'])->name('claims.payment-details.qr');
        Route::get('contact-messages', [ContactMessageController::class, 'index'])->name('contact-messages.index');
        Route::get('contributions', [ContributionController::class, 'index'])->name('contributions.index');
        Route::get('dashboard', DashboardController::class)->name('dashboard');
        Route::get('distributions', [FundDistributionController::class, 'index'])->name('distributions.index');
        Route::get('distributions/create', [FundDistributionController::class, 'create'])->name('distributions.create');
        Route::post('distributions', [FundDistributionController::class, 'store'])->name('distributions.store');
        Route::post('distributions/{distribution}/reconcile', [FundDistributionController::class, 'reconcile'])->name('distributions.reconcile');
        Route::patch('distributions/{distribution}/visibility', [FundDistributionController::class, 'visibility'])->name('distributions.visibility');
        Route::get('email-notifications', [EmailNotificationController::class, 'index'])->name('email-notifications.index');
        Route::get('email-notifications/compose', [EmailNotificationController::class, 'compose'])->name('email-notifications.compose');
        Route::post('email-notifications/compose', [EmailNotificationController::class, 'send'])->middleware('throttle:6,1')->name('email-notifications.compose.store');
        Route::get('sms-logs', [SmsLogController::class, 'index'])->name('sms-logs.index');
        Route::get('joining-fees', [JoiningFeeController::class, 'index'])->name('joining-fees.index');
        Route::post('joining-fees/{joining_fee}/verify', [JoiningFeeController::class, 'verify'])->name('joining-fees.verify');
        Route::post('joining-fees/{joining_fee}/reject', [JoiningFeeController::class, 'reject'])->name('joining-fees.reject');
        Route::post('joining-fees/{joining_fee}/record-payment', [JoiningFeeController::class, 'recordPayment'])->name('joining-fees.record-payment');
        Route::get('joining-fees/{joining_fee}/proof/{submission}', [JoiningFeeController::class, 'proof'])->name('joining-fees.proof');
        Route::get('members', [MemberController::class, 'index'])->name('members.index');
        Route::get('members/create', [MemberController::class, 'create'])->name('members.create');
        Route::post('members', [MemberController::class, 'store'])->name('members.store');
        Route::get('members/import', [MemberImportController::class, 'index'])->name('members.import');
        Route::post('members/import', [MemberImportController::class, 'store'])->middleware('throttle:10,1')->name('members.import.store');
        Route::get('members/import/template', [MemberImportController::class, 'template'])->name('members.import.template');
        Route::get('members/import/{batch}', [MemberImportController::class, 'show'])->name('members.import.show');
        Route::post('members/import/{batch}/confirm', [MemberImportController::class, 'confirm'])->name('members.import.confirm');
        Route::post('members/import/{batch}/activation', [MemberImportController::class, 'activation'])->middleware('throttle:3,1')->name('members.import.activation');
        Route::get('members/import/{batch}/errors', [MemberImportController::class, 'errors'])->name('members.import.errors');
        Route::get('membership-eligibility', [MembershipEligibilityController::class, 'index'])->name('membership-eligibility');
        Route::post('membership-eligibility/{profile}/eligible', [MembershipEligibilityController::class, 'markEligible'])->name('membership-eligibility.mark-eligible');
        Route::post('membership-eligibility/{profile}/remove', [MembershipEligibilityController::class, 'remove'])->name('membership-eligibility.remove');
        Route::get('notifications', [NotificationController::class, 'index'])->name('notifications');
        Route::post('notifications/read-all', [NotificationController::class, 'readAll'])->name('notifications.read-all');
        Route::post('notifications/{notification}/read', [NotificationController::class, 'read'])->name('notifications.read');
        Route::get('outstanding', [OutstandingContributionController::class, 'index'])->name('outstanding');
        Route::get('outstanding/export', [OutstandingContributionController::class, 'export'])->name('outstanding.export');
        Route::post('outstanding/{obligation}/remind', [OutstandingContributionController::class, 'remind'])->name('outstanding.remind');
        Route::get('payment-verification', [PaymentVerificationController::class, 'index'])->name('payment-verification.index');
        Route::post('payment-verification/{obligation}/verify', [PaymentVerificationController::class, 'verify'])->name('payment-verification.verify');
        Route::post('payment-verification/{obligation}/reject', [PaymentVerificationController::class, 'reject'])->name('payment-verification.reject');
        Route::get('payment-verification/{obligation}/proof/{submission}', [PaymentVerificationController::class, 'proof'])->name('payment-verification.proof');
        Route::get('receipts', [ReceiptController::class, 'index'])->name('receipts.index');
        Route::get('reports', [ReportController::class, 'index'])->name('reports.index');
        Route::get('reports/campaigns', [ReportController::class, 'show'])->defaults('report', 'campaigns')->name('reports.campaigns');
        Route::get('reports/contributions', [ReportController::class, 'show'])->defaults('report', 'contributions')->name('reports.contributions');
        Route::get('reports/distributions', [ReportController::class, 'show'])->defaults('report', 'distributions')->name('reports.distributions');
        Route::get('reports/joining-fees', [ReportController::class, 'show'])->defaults('report', 'joining-fees')->name('reports.joining-fees');
        Route::get('reports/members', [ReportController::class, 'show'])->defaults('report', 'members')->name('reports.members');
        Route::get('reports/{report}/export', [ReportController::class, 'export'])
            ->whereIn('report', array_keys(ReportController::REPORTS))
            ->name('reports.export');
        Route::get('reports/outstanding', OutstandingReportController::class)->name('reports.outstanding');
        Route::inertia('settings', 'admin/settings/index')->name('settings.index');
        Route::get('settings/accounts', [SettingsController::class, 'accounts'])->name('settings.accounts');
        Route::get('settings/campaigns', [SettingsController::class, 'campaigns'])->name('settings.campaigns');
        Route::get('settings/email', [SettingsController::class, 'email'])->name('settings.email');
        Route::put('settings/email', [SettingsController::class, 'updateEmail'])->name('settings.email.update');
        Route::delete('settings/email', [SettingsController::class, 'destroyEmail'])->name('settings.email.destroy');
        Route::post('settings/email/test', [SettingsController::class, 'testEmail'])->middleware('throttle:6,1')->name('settings.email.test-send');
        Route::get('settings/sms', [SettingsController::class, 'sms'])->name('settings.sms');
        Route::put('settings/sms', [SettingsController::class, 'updateSms'])->name('settings.sms.update');
        Route::delete('settings/sms', [SettingsController::class, 'destroySms'])->name('settings.sms.destroy');
        Route::post('settings/sms/test', [SettingsController::class, 'testSms'])->middleware('throttle:3,1')->name('settings.sms.test-send');
        Route::get('settings/general', [SettingsController::class, 'general'])->name('settings.general');
        Route::put('settings/general', [SettingsController::class, 'updateGeneral'])->name('settings.general.update');
        Route::get('settings/membership', [SettingsController::class, 'membership'])->name('settings.membership');
        Route::put('settings/membership', [SettingsController::class, 'updateMembership'])->name('settings.membership.update');
        Route::get('settings/payment', [SettingsController::class, 'payment'])->name('settings.payment');
        Route::put('settings/payment', [SettingsController::class, 'updatePayment'])->name('settings.payment.update');
        Route::get('settings/payment/qr', [SettingsController::class, 'paymentQr'])->name('settings.payment.qr');
        Route::inertia('settings/privacy', 'admin/settings/privacy')->name('settings.privacy');
        Route::get('faqs', [FaqController::class, 'index'])->name('faqs.index');
        Route::get('faqs/create', [FaqController::class, 'create'])->name('faqs.create');
        Route::post('faqs', [FaqController::class, 'store'])->name('faqs.store');
        Route::get('team-members', [TeamMemberController::class, 'index'])->name('team-members.index');
        Route::get('team-members/create', [TeamMemberController::class, 'create'])->name('team-members.create');
        Route::post('team-members', [TeamMemberController::class, 'store'])->name('team-members.store');
        Route::get('testimonials', [TestimonialController::class, 'index'])->name('testimonials.index');
        Route::inertia('website-content', 'admin/website-content/index')->name('website-content.index');
        Route::inertia('website-content/about', 'admin/website-content/about')->name('website-content.about');
        Route::inertia('website-content/home', 'admin/website-content/home')->name('website-content.home');
        Route::inertia('website-content/legal', 'admin/website-content/legal')->name('website-content.legal');
        Route::inertia('website-content/membership', 'admin/website-content/membership')->name('website-content.membership');
        Route::get('faqs/{faq}/edit', [FaqController::class, 'edit'])->name('faqs.edit');
        Route::put('faqs/{faq}', [FaqController::class, 'update'])->name('faqs.update');
        Route::delete('faqs/{faq}', [FaqController::class, 'destroy'])->name('faqs.destroy');
        Route::get('team-members/{teamMember}', [TeamMemberController::class, 'show'])->name('team-members.show');
        Route::get('team-members/{teamMember}/edit', [TeamMemberController::class, 'edit'])->name('team-members.edit');
        Route::put('team-members/{teamMember}', [TeamMemberController::class, 'update'])->name('team-members.update');
        Route::delete('team-members/{teamMember}', [TeamMemberController::class, 'destroy'])->name('team-members.destroy');
        Route::get('announcements/{announcement}/edit', [AnnouncementController::class, 'edit'])->name('announcements.edit');
        Route::put('announcements/{announcement}', [AnnouncementController::class, 'update'])->name('announcements.update');
        Route::get('announcements/{announcement}/preview', [AnnouncementController::class, 'preview'])->name('announcements.preview');
        Route::post('announcements/{announcement}/publish', [AnnouncementController::class, 'publish'])->name('announcements.publish');
        Route::post('announcements/{announcement}/unpublish', [AnnouncementController::class, 'unpublish'])->name('announcements.unpublish');
        Route::post('announcements/{announcement}/archive', [AnnouncementController::class, 'archive'])->name('announcements.archive');
        Route::get('applications/{application}', [ApplicationController::class, 'show'])->name('applications.show');
        Route::post('applications/{application}/approve', [ApplicationController::class, 'approve'])->name('applications.approve');
        Route::post('applications/{application}/reject', [ApplicationController::class, 'reject'])->name('applications.reject');
        Route::post('applications/{application}/request-info', [ApplicationController::class, 'requestInfo'])->name('applications.request-info');
        Route::get('campaigns/{campaign}', [CampaignController::class, 'show'])->name('campaigns.show');
        Route::get('campaigns/{campaign}/contributions', [ContributionController::class, 'forCampaign'])->name('campaigns.contributions');
        Route::get('campaigns/{campaign}/edit', [CampaignController::class, 'edit'])->name('campaigns.edit');
        Route::put('campaigns/{campaign}', [CampaignController::class, 'update'])->name('campaigns.update');
        Route::get('change-requests/{changeRequest}', [ChangeRequestController::class, 'show'])->name('change-requests.show');
        Route::post('change-requests/{changeRequest}/apply', [ChangeRequestController::class, 'apply'])->name('change-requests.apply');
        Route::post('change-requests/{changeRequest}/decline', [ChangeRequestController::class, 'decline'])->name('change-requests.decline');
        Route::get('contact-messages/{contactMessage}', [ContactMessageController::class, 'show'])->name('contact-messages.show');
        Route::post('contact-messages/{contactMessage}/reply', [ContactMessageController::class, 'reply'])->name('contact-messages.reply');
        Route::delete('contact-messages/{contactMessage}', [ContactMessageController::class, 'destroy'])->name('contact-messages.destroy');
        Route::get('contributions/{obligation}', [ContributionController::class, 'show'])->name('contributions.show');
        Route::get('distributions/{distribution}', [FundDistributionController::class, 'show'])->name('distributions.show');
        Route::get('joining-fees/{joining_fee}', [JoiningFeeController::class, 'show'])->name('joining-fees.show');
        Route::get('members/{member}', [MemberController::class, 'show'])->name('members.show');
        Route::post('members/{member}/terminate', [MemberController::class, 'terminate'])->name('members.terminate');
        Route::post('members/{member}/restore', [MemberController::class, 'restore'])->name('members.restore');
        Route::post('contributions/{obligation}/record-payment', [ContributionController::class, 'recordPayment'])->name('contributions.record-payment');
        Route::post('members/{member}/family/{familyMember}/deactivate', [FamilyMemberController::class, 'deactivate'])->name('members.family.deactivate');
        Route::post('members/{member}/family/{familyMember}/reactivate', [FamilyMemberController::class, 'reactivate'])->name('members.family.reactivate');
        Route::get('members/{member}/edit', [MemberController::class, 'edit'])->name('members.edit');
        Route::put('members/{member}', [MemberController::class, 'update'])->name('members.update');
        Route::get('payment-verification/{obligation}', [PaymentVerificationController::class, 'show'])->name('payment-verification.show');
        Route::get('receipts/{receipt}', [ReceiptController::class, 'show'])->name('receipts.show');
        Route::get('testimonials/{testimonial}', [TestimonialController::class, 'show'])->name('testimonials.show');
        Route::post('testimonials/{testimonial}/approve', [TestimonialController::class, 'approve'])->name('testimonials.approve');
        Route::post('testimonials/{testimonial}/reject', [TestimonialController::class, 'reject'])->name('testimonials.reject');
        Route::post('testimonials/{testimonial}/hide', [TestimonialController::class, 'hide'])->name('testimonials.hide');
        Route::delete('testimonials/{testimonial}', [TestimonialController::class, 'destroy'])->name('testimonials.destroy');
    });
