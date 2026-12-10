<?php

use App\Enums\RoleEnum;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\MemberEmailChangeCodeNotification;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);

    $this->profile = MemberProfile::factory()->create([
        'phone' => '2025550100',
        'country' => 'USA',
        'state' => 'Maryland',
        'city' => 'Silver Spring',
    ]);
    $this->profile->user->assignRole(RoleEnum::USER->value);
    $this->member = $this->profile->user;
});

function profilePayload(array $overrides = []): array
{
    return array_merge([
        'name' => 'Amina Hassan',
        'email' => 'amina@example.com',
        'phone' => '2405550199',
        'country' => 'USA',
        'state' => 'Virginia',
        'city' => 'Arlington',
    ], $overrides);
}

test('the page shows the authenticated member\'s profile from the database', function () {
    $this->member->update(['name' => 'Saved Name', 'email' => 'saved@example.com']);

    $this->actingAs($this->member)
        ->get(route('member.profile'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/profile')
            ->where('profile.name', 'Saved Name')
            ->where('profile.email', 'saved@example.com')
            ->where('profile.phone', '2025550100')
            ->where('profile.state', 'Maryland')
            ->where('profile.city', 'Silver Spring')
            ->where('profile.pendingEmail', null));
});

test('a member can update personal and contact fields without changing email', function () {
    $email = $this->member->email;

    $this->actingAs($this->member)
        ->patch(route('member.profile.update'), profilePayload([
            'email' => $email,
            'name' => '  Updated Name  ',
            'phone' => '3015550111',
            'state' => 'District of Columbia',
            'city' => 'Washington',
        ]))
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $this->member->refresh();
    $this->profile->refresh();

    expect($this->member->name)->toBe('Updated Name')
        ->and($this->member->email)->toBe($email)
        ->and($this->member->pending_email)->toBeNull()
        ->and($this->profile->phone)->toBe('3015550111')
        ->and($this->profile->state)->toBe('District of Columbia')
        ->and($this->profile->city)->toBe('Washington')
        ->and($this->profile->country)->toBe('USA');
});

test('a member can upload and remove a profile photo', function () {
    Storage::fake('public');

    $this->actingAs($this->member)
        ->patch(route('member.profile.update'), profilePayload([
            'email' => $this->member->email,
            'avatar' => UploadedFile::fake()->image('avatar.jpg'),
        ]))
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $this->member->refresh();

    expect($this->member->avatar)->not->toBeNull();
    Storage::disk('public')->assertExists($this->member->avatar);

    $previous = $this->member->avatar;

    $this->actingAs($this->member)
        ->patch(route('member.profile.update'), profilePayload([
            'email' => $this->member->email,
            'remove_avatar' => true,
        ]))
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $this->member->refresh();

    expect($this->member->avatar)->toBeNull();
    Storage::disk('public')->assertMissing($previous);
});

test('avatar upload works via browser-like POST method spoofing', function () {
    Storage::fake('public');

    $this->actingAs($this->member)
        ->post(route('member.profile.update'), profilePayload([
            'email' => $this->member->email,
            '_method' => 'patch',
            'avatar' => UploadedFile::fake()->image('spoofed.jpg'),
        ]))
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $this->member->refresh();

    expect($this->member->avatar)->not->toBeNull();
    Storage::disk('public')->assertExists($this->member->avatar);
});

test('changing email starts a pending OTP flow without updating the login email yet', function () {
    Notification::fake();

    $current = $this->member->email;

    $this->actingAs($this->member)
        ->patch(route('member.profile.update'), profilePayload([
            'email' => 'new-address@example.com',
        ]))
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $this->member->refresh();

    expect($this->member->email)->toBe($current)
        ->and($this->member->pending_email)->toBe('new-address@example.com');

    Notification::assertSentOnDemand(MemberEmailChangeCodeNotification::class);

    $this->actingAs($this->member)
        ->get(route('member.profile'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('profile.email', $current)
            ->where('profile.pendingEmail', 'new-address@example.com'));
});

test('a correct OTP applies the pending email and clears the pending state', function () {
    $this->member->forceFill(['pending_email' => 'verified@example.com'])->save();
    Cache::put("member-email-change:{$this->member->id}", [
        'hash' => hash('sha256', '123456'),
        'attempts' => 0,
    ], 900);

    $this->actingAs($this->member)
        ->post(route('member.profile.email-change.verify'), ['code' => '123456'])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $this->member->refresh();

    expect($this->member->email)->toBe('verified@example.com')
        ->and($this->member->pending_email)->toBeNull()
        ->and($this->member->email_verified_at)->not->toBeNull();

    expect(Cache::has("member-email-change:{$this->member->id}"))->toBeFalse();
});

test('an incorrect OTP is rejected and does not change the email', function () {
    $current = $this->member->email;
    $this->member->forceFill(['pending_email' => 'pending@example.com'])->save();
    Cache::put("member-email-change:{$this->member->id}", [
        'hash' => hash('sha256', '123456'),
        'attempts' => 0,
    ], 900);

    $this->actingAs($this->member)
        ->post(route('member.profile.email-change.verify'), ['code' => '000000'])
        ->assertSessionHasErrors('code');

    $this->member->refresh();

    expect($this->member->email)->toBe($current)
        ->and($this->member->pending_email)->toBe('pending@example.com');
});

test('resending the OTP is throttled', function () {
    Notification::fake();

    $this->member->forceFill(['pending_email' => 'pending@example.com'])->save();
    Cache::put("member-email-change-resend:{$this->member->id}", true, 60);

    $this->actingAs($this->member)
        ->post(route('member.profile.email-change.resend'))
        ->assertSessionHasErrors('email');

    Notification::assertNothingSent();
});

test('cancelling an email change clears pending email and cache', function () {
    $this->member->forceFill(['pending_email' => 'pending@example.com'])->save();
    Cache::put("member-email-change:{$this->member->id}", [
        'hash' => hash('sha256', '123456'),
        'attempts' => 0,
    ], 900);

    $this->actingAs($this->member)
        ->delete(route('member.profile.email-change.cancel'))
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $this->member->refresh();

    expect($this->member->pending_email)->toBeNull();
    expect(Cache::has("member-email-change:{$this->member->id}"))->toBeFalse();
});

test('duplicate emails and non-USA countries are rejected', function (array $override, string $field) {
    User::factory()->create(['email' => 'taken@example.com']);

    $this->actingAs($this->member)
        ->patch(route('member.profile.update'), profilePayload(array_merge([
            'email' => $this->member->email,
        ], $override)))
        ->assertSessionHasErrors($field);
})->with([
    'duplicate email' => [['email' => 'taken@example.com'], 'email'],
    'invalid country' => [['country' => 'Canada'], 'country'],
]);

test('admins and guests cannot use the profile endpoints', function () {
    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    $this->actingAs($admin)
        ->get(route('member.profile'))
        ->assertForbidden();

    $this->actingAs($admin)
        ->patch(route('member.profile.update'), profilePayload())
        ->assertForbidden();

    auth()->logout();

    $this->get(route('member.profile'))->assertRedirect(route('login'));
    $this->patch(route('member.profile.update'), profilePayload())->assertRedirect(route('login'));
});

test('a member without a profile sees their account details and can save to create one', function () {
    $user = User::factory()->create([
        'name' => 'No Profile Yet',
        'email' => 'noprofile@example.com',
    ]);
    $user->assignRole(RoleEnum::USER->value);

    $this->actingAs($user)
        ->get(route('member.profile'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('profile.name', 'No Profile Yet')
            ->where('profile.email', 'noprofile@example.com')
            ->where('profile.phone', ''));

    $this->actingAs($user)
        ->patch(route('member.profile.update'), profilePayload(['email' => $user->email]))
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $user->refresh();

    expect($user->memberProfile)->not->toBeNull()
        ->and($user->name)->toBe('Amina Hassan')
        ->and($user->memberProfile->phone)->toBe('2405550199')
        ->and($user->memberProfile->state)->toBe('Virginia')
        ->and($user->memberProfile->city)->toBe('Arlington');
});

test('a photo is not stored when another field fails validation', function () {
    Storage::fake('public');

    $this->actingAs($this->member)
        ->patch(route('member.profile.update'), profilePayload([
            'email' => $this->member->email,
            'phone' => '',
            'avatar' => UploadedFile::fake()->image('avatar.png'),
        ]))
        ->assertSessionHasErrors('phone');

    expect($this->member->refresh()->avatar)->toBeNull()
        ->and(Storage::disk('public')->allFiles())->toBeEmpty();
});

test('unsupported or oversized photos are rejected with an avatar error', function (UploadedFile $file) {
    Storage::fake('public');

    $this->actingAs($this->member)
        ->patch(route('member.profile.update'), profilePayload([
            'email' => $this->member->email,
            'avatar' => $file,
        ]))
        ->assertSessionHasErrors('avatar');

    expect($this->member->refresh()->avatar)->toBeNull()
        ->and(Storage::disk('public')->allFiles())->toBeEmpty();
})->with([
    'svg' => fn () => UploadedFile::fake()->create('logo.svg', 10, 'image/svg+xml'),
    'heic' => fn () => UploadedFile::fake()->create('photo.heic', 100, 'image/heic'),
    'pdf' => fn () => UploadedFile::fake()->create('doc.pdf', 100, 'application/pdf'),
    'over 2 MB' => fn () => UploadedFile::fake()->image('big.jpg')->size(3000),
]);

test('replacing a photo removes the old file and stores the new one', function () {
    Storage::fake('public');

    $this->actingAs($this->member)->patch(route('member.profile.update'), profilePayload([
        'email' => $this->member->email,
        'avatar' => UploadedFile::fake()->image('first.jpg'),
    ]));

    $first = $this->member->refresh()->avatar;

    $this->actingAs($this->member)->patch(route('member.profile.update'), profilePayload([
        'email' => $this->member->email,
        'avatar' => UploadedFile::fake()->image('second.png'),
    ]));

    $second = $this->member->refresh()->avatar;

    expect($second)->not->toBe($first);
    Storage::disk('public')->assertMissing($first);
    Storage::disk('public')->assertExists($second);
});
