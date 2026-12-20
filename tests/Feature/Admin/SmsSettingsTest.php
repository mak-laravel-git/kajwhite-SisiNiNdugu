<?php

use App\Enums\RoleEnum;
use App\Models\AdminActivity;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use App\Models\Setting;
use App\Models\SmsLog;
use App\Models\User;
use App\Notifications\CampaignPublishedNotification;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
    $this->member = User::factory()->create();
    $this->member->assignRole(RoleEnum::USER->value);
});

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function smsForm(array $overrides = []): array
{
    return [
        'driver' => 'twilio',
        'account_sid' => 'AC'.str_repeat('a', 32),
        'auth_token' => 'twilio-secret-token',
        'from_number' => '+1 202-555-0100',
        'messaging_service_sid' => '',
        'events' => ['campaign_published' => true],
        'current_password' => 'password',
        ...$overrides,
    ];
}

function smsCampaignNotification(): array
{
    $user = MemberProfile::factory()->probationary()->create(['phone' => '+1 202-555-3000'])->user;
    $obligation = CampaignObligation::factory()->create([
        'campaign_id' => Campaign::factory()->published()->create()->id,
        'member_profile_id' => $user->memberProfile->id,
        'amount_due_cents' => 2500,
    ]);

    return [$user, new CampaignPublishedNotification($obligation)];
}

test('only admins can open or change SMS settings', function () {
    $this->get(route('admin.settings.sms'))->assertRedirect();
    $this->actingAs($this->member);
    $this->get(route('admin.settings.sms'))->assertForbidden();
    $this->put(route('admin.settings.sms.update'), smsForm())->assertForbidden();
    $this->delete(route('admin.settings.sms.destroy'), ['current_password' => 'password'])->assertForbidden();
    $this->post(route('admin.settings.sms.test-send'), ['to' => '+1 202-555-0100'])->assertForbidden();
});

test('the page shows the server defaults and never the token', function () {
    config(['sms.twilio.token' => 'env-secret-token']);

    $this->actingAs($this->admin)->get(route('admin.settings.sms'))
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/settings/sms')
            ->where('settings.custom', false)
            ->where('settings.driver', 'log')
            ->where('settings.hasToken', true)
            ->where('settings.events.campaign_published', true)
            ->missing('settings.token'));
});

test('saving stores the token encrypted and never sends it back', function () {
    $this->actingAs($this->admin)->put(route('admin.settings.sms.update'), smsForm())->assertRedirect(route('admin.settings.sms'));

    $stored = Setting::query()->where('key', 'sms')->firstOrFail()->value;
    expect($stored['token'])->not->toContain('twilio-secret-token')
        ->and($stored['from'])->toBe('+12025550100')
        ->and($stored['events']['campaign_published'])->toBeTrue()
        ->and($stored['events']['payment_rejected'])->toBeFalse();
    expect(AdminActivity::query()->where('action', 'Updated SMS settings')->exists())->toBeTrue();

    $this->get(route('admin.settings.sms'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('settings.custom', true)
            ->where('settings.hasToken', true)
            ->where('settings.accountSid', 'AC'.str_repeat('a', 32))
            ->missing('settings.token')
            ->missing('settings.authToken'));
});

test('a blank token keeps the saved one', function () {
    $this->actingAs($this->admin)->put(route('admin.settings.sms.update'), smsForm());
    $before = Setting::query()->where('key', 'sms')->firstOrFail()->value['token'];

    $this->put(route('admin.settings.sms.update'), smsForm(['auth_token' => '']))->assertSessionHasNoErrors();

    expect(Setting::query()->where('key', 'sms')->firstOrFail()->value['token'])->toBe($before);
});

test('saving needs the current password and valid Twilio details', function () {
    $this->actingAs($this->admin);

    $this->put(route('admin.settings.sms.update'), smsForm(['current_password' => 'wrong']))->assertSessionHasErrors('current_password');
    $this->put(route('admin.settings.sms.update'), smsForm(['account_sid' => 'nope']))->assertSessionHasErrors('account_sid');
    $this->put(route('admin.settings.sms.update'), smsForm(['auth_token' => '']))->assertSessionHasErrors('auth_token');
    $this->put(route('admin.settings.sms.update'), smsForm(['from_number' => '12']))->assertSessionHasErrors('from_number');
    $this->put(route('admin.settings.sms.update'), smsForm(['from_number' => '']))->assertSessionHasErrors('from_number');
    $this->put(route('admin.settings.sms.update'), smsForm(['from_number' => '', 'messaging_service_sid' => 'bad']))->assertSessionHasErrors('messaging_service_sid');
    $this->put(route('admin.settings.sms.update'), smsForm(['driver' => 'carrier-pigeon']))->assertSessionHasErrors('driver');
    expect(Setting::query()->where('key', 'sms')->exists())->toBeFalse();

    $this->put(route('admin.settings.sms.update'), smsForm(['from_number' => '', 'messaging_service_sid' => 'MG'.str_repeat('b', 32)]))->assertSessionHasNoErrors();
});

test('log mode needs no Twilio details', function () {
    $this->actingAs($this->admin)
        ->put(route('admin.settings.sms.update'), ['driver' => 'log', 'current_password' => 'password'])
        ->assertSessionHasNoErrors();

    expect(Setting::query()->where('key', 'sms')->firstOrFail()->value['driver'])->toBe('log');
});

test('settings saved in the panel override the server and revert when removed', function () {
    config(['sms.driver' => 'log']);
    Http::fake(['api.twilio.com/*' => Http::response(['sid' => 'SM900'], 201)]);
    [$user, $notification] = smsCampaignNotification();

    $this->actingAs($this->admin)->put(route('admin.settings.sms.update'), smsForm());
    $user->notify($notification);

    Http::assertSent(fn ($request) => str_contains($request->url(), '/Accounts/AC'.str_repeat('a', 32).'/Messages.json')
        && $request['From'] === '+12025550100'
        && $request['To'] === '+12025553000');
    expect(SmsLog::query()->sole())->toMatchArray(['driver' => 'twilio', 'status' => 'sent', 'provider_message_id' => 'SM900']);

    $this->delete(route('admin.settings.sms.destroy'), ['current_password' => 'wrong'])->assertSessionHasErrors('current_password');
    $this->delete(route('admin.settings.sms.destroy'), ['current_password' => 'password'])->assertRedirect(route('admin.settings.sms'));
    expect(Setting::query()->where('key', 'sms')->exists())->toBeFalse()
        ->and(AdminActivity::query()->where('action', 'Reverted SMS settings to the server default')->exists())->toBeTrue();

    Http::fake();
    SmsLog::query()->delete();
    $user->notify(smsCampaignNotification()[1]);

    Http::assertNothingSent();
    expect(SmsLog::query()->first()->driver)->toBe('log');
});

test('turning a text off in the panel stops that text only', function () {
    $this->actingAs($this->admin)->put(route('admin.settings.sms.update'), ['driver' => 'log', 'events' => ['payment_verified' => true], 'current_password' => 'password']);
    [$user, $notification] = smsCampaignNotification();

    $user->notify($notification);

    expect(SmsLog::query()->count())->toBe(0);
});

test('a test text goes to the typed number and shows in SMS History', function () {
    $this->actingAs($this->admin)->post(route('admin.settings.sms.test-send'), ['to' => '202-555-0100'])
        ->assertRedirect(route('admin.settings.sms'));

    expect(SmsLog::query()->sole())->toMatchArray(['to' => '+12025550100', 'event' => 'test', 'status' => 'logged', 'user_id' => $this->admin->id]);
});

test('a test text uses Twilio when it is saved and reports a failure without throwing', function () {
    $this->actingAs($this->admin)->put(route('admin.settings.sms.update'), smsForm());
    Http::fake(['api.twilio.com/*' => Http::response(['code' => 21608], 400)]);

    $this->post(route('admin.settings.sms.test-send'), ['to' => '+1 202-555-0100'])->assertRedirect(route('admin.settings.sms'));

    expect(SmsLog::query()->sole())->toMatchArray(['status' => 'failed', 'error' => 'Twilio error 21608']);
});

test('a test text needs a valid number and is throttled', function () {
    $this->actingAs($this->admin);

    $this->post(route('admin.settings.sms.test-send'), ['to' => 'abc'])->assertSessionHasErrors('to');
    expect(SmsLog::query()->count())->toBe(0);

    foreach (range(1, 2) as $ignored) {
        $this->post(route('admin.settings.sms.test-send'), ['to' => '+1 202-555-0100'])->assertRedirect();
    }
    $this->post(route('admin.settings.sms.test-send'), ['to' => '+1 202-555-0100'])->assertStatus(429);
});
