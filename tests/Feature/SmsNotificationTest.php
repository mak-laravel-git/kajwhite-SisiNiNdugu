<?php

use App\Channels\SmsChannel;
use App\Enums\RoleEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\JoiningFeeObligation;
use App\Models\MemberProfile;
use App\Models\SmsLog;
use App\Models\User;
use App\Notifications\AnnouncementPublishedNotification;
use App\Notifications\AnnualFeeReminderNotification;
use App\Notifications\CampaignPublishedNotification;
use App\Notifications\ContributionReminderNotification;
use App\Notifications\MembershipStatusNotification;
use App\Notifications\PaymentRejectedNotification;
use App\Notifications\PaymentVerifiedNotification;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

function smsMember(array $profile = []): User
{
    return MemberProfile::factory()->probationary()->create(['phone' => '+1 202-555-3000', ...$profile])->user;
}

function smsObligation(User $user, int $cents = 2500): CampaignObligation
{
    return CampaignObligation::factory()->create([
        'campaign_id' => Campaign::factory()->published()->create(['title' => 'Support for the Juma family'])->id,
        'member_profile_id' => $user->memberProfile->id,
        'amount_due_cents' => $cents,
    ]);
}

test('the log driver records the text and sends nothing', function () {
    Http::fake();
    $user = smsMember();

    $user->notify(new CampaignPublishedNotification(smsObligation($user)));

    $log = SmsLog::query()->sole();
    expect($log->status)->toBe('logged')
        ->and($log->driver)->toBe('log')
        ->and($log->user_id)->toBe($user->id)
        ->and($log->to)->toBe('+12025553000')
        ->and($log->event)->toBe('campaign_published')
        ->and($log->body)->toContain('Support for the Juma family')->toContain('$25.00')->toContain('Reply STOP to opt out.');
    Http::assertNothingSent();
});

test('the twilio driver sends to the member own number and keeps the message id', function () {
    config(['sms.driver' => 'twilio', 'sms.twilio.sid' => 'ACtest', 'sms.twilio.token' => 'secret', 'sms.twilio.from' => '+15005550006']);
    Http::fake(['api.twilio.com/*' => Http::response(['sid' => 'SM123'], 201)]);
    $user = smsMember();

    $user->notify(new PaymentVerifiedNotification(2500, route('member.joining-fee')));

    Http::assertSent(fn ($request) => str_contains($request->url(), '/Accounts/ACtest/Messages.json')
        && $request['To'] === '+12025553000'
        && $request['From'] === '+15005550006'
        && str_contains($request['Body'], '$25.00'));

    expect(SmsLog::query()->sole())->status->toBe('sent')->provider_message_id->toBe('SM123')->driver->toBe('twilio');
});

test('a provider failure is recorded and never breaks the notification', function () {
    config(['sms.driver' => 'twilio', 'sms.twilio.sid' => 'ACtest', 'sms.twilio.token' => 'secret', 'sms.twilio.from' => '+15005550006']);
    Http::fake(['api.twilio.com/*' => Http::response(['code' => 21211], 400)]);
    $user = smsMember();

    $user->notify(new PaymentRejectedNotification(2500, route('member.joining-fee')));

    expect(SmsLog::query()->sole())->status->toBe('failed')->error->toBe('Twilio error 21211')
        ->and($user->notifications()->count())->toBe(1);
});

test('twilio without credentials fails safely', function () {
    config(['sms.driver' => 'twilio', 'sms.twilio.sid' => null, 'sms.twilio.token' => null]);
    Http::fake();

    smsMember()->notify(new PaymentVerifiedNotification(100, route('member.joining-fee')));

    expect(SmsLog::query()->sole())->status->toBe('failed')->error->toBe('Twilio is not configured');
    Http::assertNothingSent();
});

test('a member without a valid phone is skipped, not texted', function () {
    $user = smsMember(['phone' => null]);

    $user->notify(new PaymentVerifiedNotification(100, route('member.joining-fee')));

    expect(SmsLog::query()->sole())->status->toBe('skipped')->error->toBe('No valid phone number');
});

test('a text only ever goes to the notified member, even when a phone number is shared', function () {
    $a = smsMember(['phone' => '+1 202-555-3000']);
    $b = smsMember(['phone' => '+1 202-555-3000']);
    $b->update(['name' => 'Bahati Secret']);
    smsObligation($b, 99900);
    $obligation = smsObligation($a, 1500);

    $a->notify(new CampaignPublishedNotification($obligation));

    $log = SmsLog::query()->sole();
    expect($log->user_id)->toBe($a->id)
        ->and($log->body)->toContain('$15.00')->not->toContain('Bahati')->not->toContain('999.00');
});

test('every recommended event produces its own text and key', function (Closure $make, string $event, string $contains) {
    $user = smsMember();
    $notification = $make($user);

    expect($notification->smsEvent($user))->toBe($event)
        ->and($notification->via($user))->toContain(SmsChannel::class)
        ->and($notification->toSms($user))->toContain($contains);
})->with([
    'campaign' => [fn (User $u) => new CampaignPublishedNotification(smsObligation($u)), 'campaign_published', 'Support for the Juma family'],
    'announcement' => [fn () => new AnnouncementPublishedNotification(7, 'Amina Juma'), 'death_announcement', 'Amina Juma'],
    'due soon' => [fn (User $u) => new ContributionReminderNotification(smsObligation($u)), 'contribution_due_soon', 'is due'],
    'annual final warning' => [fn () => new AnnualFeeReminderNotification(JoiningFeeObligation::factory()->create(), beforeRemoval: true), 'annual_fee_final_warning', 'Final warning'],
    'suspended' => [fn () => new MembershipStatusNotification(MembershipStatusNotification::SUSPENDED), 'account_suspended', 'suspended'],
    'removed' => [fn () => new MembershipStatusNotification(MembershipStatusNotification::REMOVED), 'account_removed', 'status changed'],
    'removed for fee' => [fn () => new MembershipStatusNotification(MembershipStatusNotification::REMOVED_FOR_FEE), 'account_removed', 'annual fee was not paid'],
    'verified' => [fn () => new PaymentVerifiedNotification(100, 'https://example.test/p'), 'payment_verified', 'verified'],
    'rejected' => [fn () => new PaymentRejectedNotification(100, 'https://example.test/p'), 'payment_rejected', 'could not verify'],
]);

test('overdue contributions use the overdue text', function () {
    $user = smsMember();
    $obligation = smsObligation($user);
    $obligation->campaign->update(['due_at' => now()->subDays(2)]);

    $notification = new ContributionReminderNotification($obligation->fresh());

    expect($notification->smsEvent($user))->toBe('contribution_overdue')
        ->and($notification->toSms($user))->toContain('overdue');
});

test('other notifications and events that are switched off send no text', function () {
    $user = smsMember();

    foreach ([MembershipStatusNotification::APPROVED, MembershipStatusNotification::REJECTED, MembershipStatusNotification::APPLICATION_RECEIVED] as $event) {
        expect((new MembershipStatusNotification($event))->via($user))->not->toContain(SmsChannel::class);
    }

    expect((new AnnualFeeReminderNotification(JoiningFeeObligation::factory()->create()))->via($user))->not->toContain(SmsChannel::class);

    config(['sms.events.payment_verified' => false]);
    $user->notify(new PaymentVerifiedNotification(100, route('member.joining-fee')));

    expect(SmsLog::query()->count())->toBe(0);
});

describe('SMS history page', function () {
    beforeEach(function () {
        $this->seed([PermissionSeeder::class, RoleSeeder::class]);
        $this->admin = User::factory()->create()->assignRole(RoleEnum::ADMIN->value);
    });

    test('an admin sees and filters the log', function () {
        SmsLog::factory()->create(['status' => 'sent', 'event' => 'payment_verified']);
        SmsLog::factory()->create(['status' => 'failed', 'error' => 'Twilio error 21211']);

        $this->actingAs($this->admin)->get(route('admin.sms-logs.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/sms-logs/index')
                ->has('items', 2)
                ->where('driver', 'log'));

        $this->get(route('admin.sms-logs.index', ['status' => 'failed']))
            ->assertInertia(fn (Assert $page) => $page->has('items', 1)->where('items.0.status', 'failed'));
    });

    test('guests and members cannot open it', function () {
        $this->get(route('admin.sms-logs.index'))->assertRedirect(route('login'));

        $this->actingAs(smsMember())->get(route('admin.sms-logs.index'))->assertForbidden();
    });
});
