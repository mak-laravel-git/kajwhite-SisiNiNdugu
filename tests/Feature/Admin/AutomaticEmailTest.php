<?php

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\RoleEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\JoiningFeeObligation;
use App\Models\JoiningFeeSubmission;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\CampaignPublishedNotification;
use App\Notifications\ContributionReminderNotification;
use App\Notifications\PaymentVerifiedNotification;
use App\Services\CampaignContributionService;
use App\Services\JoiningFeeService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Notification;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Notification::fake();
    config(['snn.suspension_grace_days' => 7]);

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

function contributor(): MemberProfile
{
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::USER->value);

    return MemberProfile::factory()->eligible()->create(['user_id' => $user->id]);
}

function owedDueIn(int $days, ?MemberProfile $profile = null): CampaignObligation
{
    return CampaignObligation::factory()->create([
        'campaign_id' => Campaign::factory()->published()->create(['due_at' => now()->addDays($days)->endOfDay()->startOfSecond()])->id,
        'member_profile_id' => ($profile ?? contributor())->id,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);
}

test('publishing a campaign emails each contributor once', function () {
    $member = contributor();
    $campaign = Campaign::factory()->create(['date_of_loss' => now()->toDateString()]);

    $this->actingAs($this->admin)->post(route('admin.campaigns.publish', $campaign))->assertRedirect();
    $this->actingAs($this->admin)->post(route('admin.campaigns.publish', $campaign));

    Notification::assertSentToTimes($member->user, CampaignPublishedNotification::class, 1);
    Notification::assertNotSentTo($this->admin, CampaignPublishedNotification::class);
});

test('a verified contribution is confirmed to the member', function () {
    $obligation = owedDueIn(3);

    app(CampaignContributionService::class)->recordByAdmin($obligation, $this->admin, 'ZL-1', now()->toDateString());

    Notification::assertSentTo($obligation->memberProfile->user, PaymentVerifiedNotification::class,
        fn (PaymentVerifiedNotification $mail) => $mail->campaignTitle === $obligation->campaign->title);
});

test('a verified joining fee is confirmed to the applicant', function () {
    $profile = MemberProfile::factory()->create();
    $fee = JoiningFeeObligation::factory()->create([
        'member_profile_id' => $profile->id,
        'status' => JoiningFeeStatusEnum::SUBMITTED,
    ]);
    JoiningFeeSubmission::factory()->create([
        'joining_fee_obligation_id' => $fee->id,
        'status' => JoiningFeeSubmission::STATUS_SUBMITTED,
    ]);

    app(JoiningFeeService::class)->verify($fee, $this->admin);

    Notification::assertSentTo($profile->user, PaymentVerifiedNotification::class,
        fn (PaymentVerifiedNotification $mail) => $mail->campaignTitle === null);
});

test('automatic reminders go out once before and once after the deadline', function () {
    $dueSoon = owedDueIn(1);
    $later = owedDueIn(6);
    $justMissed = owedDueIn(-1);
    $longAgo = owedDueIn(-30);

    $this->artisan('campaigns:send-reminders')->assertSuccessful();
    $this->artisan('campaigns:send-reminders')->assertSuccessful();

    Notification::assertSentToTimes($dueSoon->memberProfile->user, ContributionReminderNotification::class, 1);
    Notification::assertSentToTimes($justMissed->memberProfile->user, ContributionReminderNotification::class, 1);
    Notification::assertNotSentTo($later->memberProfile->user, ContributionReminderNotification::class);
    Notification::assertNotSentTo($longAgo->memberProfile->user, ContributionReminderNotification::class);

    // The same obligation is reminded again once it becomes overdue.
    $this->travel(2)->days();
    $this->artisan('campaigns:send-reminders')->assertSuccessful();

    Notification::assertSentToTimes($dueSoon->memberProfile->user, ContributionReminderNotification::class, 2);
});
