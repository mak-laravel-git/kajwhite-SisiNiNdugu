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

/**
 * @return array{0: User, 1: MemberProfile}
 */
function approvedMemberWithProfile(): array
{
    $profile = MemberProfile::factory()->probationary()->create([
        'membership_number' => 42,
    ]);
    $profile->user->assignRole(RoleEnum::USER->value);

    return [$profile->user, $profile];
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
            ->where('profile.phone', '+1 202-555-0100')
            ->where('profile.state', 'Maryland')
            ->where('profile.city', 'Silver Spring')
            ->where('profile.pendingEmail', null)
            ->where('canEditMembershipInfo', false));
});

test('a pending applicant cannot update profile or email-change endpoints', function () {
    $email = $this->member->email;

    $this->actingAs($this->member)
        ->patch(route('member.profile.update'), profilePayload([
            'email' => $email,
            'name' => 'Updated Name',
        ]))
        ->assertForbidden();

    expect($this->member->refresh()->name)->not->toBe('Updated Name')
        ->and($this->profile->refresh()->phone)->toBe('+1 202-555-0100');

    $this->member->forceFill(['pending_email' => 'pending@example.com'])->save();
    Cache::put("member-email-change:{$this->member->id}", [
        'hash' => hash('sha256', '123456'),
        'attempts' => 0,
    ], 900);

    $this->actingAs($this->member)
        ->post(route('member.profile.email-change.verify'), ['code' => '123456'])
        ->assertForbidden();

    $this->actingAs($this->member)
        ->post(route('member.profile.email-change.resend'))
        ->assertForbidden();

    $this->actingAs($this->member)
        ->delete(route('member.profile.email-change.cancel'))
        ->assertForbidden();

    expect($this->member->refresh()->pending_email)->toBe('pending@example.com')
        ->and($this->member->email)->toBe($email);
});

test('an approved member cannot update profile information', function () {
    [$user, $profile] = approvedMemberWithProfile();
    $originalName = $user->name;
    $originalPhone = $profile->phone;

    $this->actingAs($user)
        ->get(route('member.profile'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('canEditMembershipInfo', false));

    $this->actingAs($user)
        ->patch(route('member.profile.update'), profilePayload([
            'email' => $user->email,
            'name' => 'Should Not Save',
            'phone' => '3015559999',
        ]))
        ->assertForbidden();

    expect($user->refresh()->name)->toBe($originalName)
        ->and($profile->refresh()->phone)->toBe($originalPhone);
});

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

test('a member without a profile can view and save to create one, then becomes locked', function () {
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
            ->where('profile.phone', '')
            ->where('canEditMembershipInfo', true));

    $this->actingAs($user)
        ->patch(route('member.profile.update'), profilePayload(['email' => $user->email]))
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $user->refresh();

    expect($user->memberProfile)->not->toBeNull()
        ->and($user->name)->toBe('Amina Hassan')
        ->and($user->memberProfile->phone)->toBe('+1 240-555-0199')
        ->and($user->memberProfile->state)->toBe('Virginia')
        ->and($user->memberProfile->city)->toBe('Arlington')
        ->and($user->canEditMembershipInfo())->toBeFalse();

    $this->actingAs($user)
        ->get(route('member.profile'))
        ->assertInertia(fn (Assert $page) => $page->where('canEditMembershipInfo', false));

    $this->actingAs($user)
        ->patch(route('member.profile.update'), profilePayload([
            'email' => $user->email,
            'name' => 'Locked Name',
        ]))
        ->assertForbidden();
});

test('a member without a profile can upload a photo on first save', function () {
    Storage::fake('public');

    $user = User::factory()->create(['email' => 'photo@example.com']);
    $user->assignRole(RoleEnum::USER->value);

    $this->actingAs($user)
        ->patch(route('member.profile.update'), profilePayload([
            'email' => $user->email,
            'avatar' => UploadedFile::fake()->image('avatar.jpg'),
        ]))
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $user->refresh();

    expect($user->avatar)->not->toBeNull();
    Storage::disk('public')->assertExists($user->avatar);
});

test('changing email on first save starts a pending OTP flow', function () {
    Notification::fake();

    $user = User::factory()->create(['email' => 'original@example.com']);
    $user->assignRole(RoleEnum::USER->value);

    $this->actingAs($user)
        ->patch(route('member.profile.update'), profilePayload([
            'email' => 'new-address@example.com',
        ]))
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $user->refresh();

    expect($user->email)->toBe('original@example.com')
        ->and($user->pending_email)->toBe('new-address@example.com')
        ->and($user->memberProfile)->not->toBeNull()
        ->and($user->canEditMembershipInfo())->toBeFalse();

    Notification::assertSentOnDemand(MemberEmailChangeCodeNotification::class);

    $this->actingAs($user)
        ->post(route('member.profile.email-change.verify'), ['code' => '123456'])
        ->assertForbidden();
});

test('duplicate emails and non-USA countries are rejected before a profile exists', function (array $override, string $field) {
    User::factory()->create(['email' => 'taken@example.com']);

    $user = User::factory()->create(['email' => 'fresh@example.com']);
    $user->assignRole(RoleEnum::USER->value);

    $this->actingAs($user)
        ->patch(route('member.profile.update'), profilePayload(array_merge([
            'email' => $user->email,
        ], $override)))
        ->assertSessionHasErrors($field);
})->with([
    'duplicate email' => [['email' => 'taken@example.com'], 'email'],
    'invalid country' => [['country' => 'Canada'], 'country'],
]);

test('unsupported or oversized photos are rejected with an avatar error before a profile exists', function (UploadedFile $file) {
    Storage::fake('public');

    $user = User::factory()->create(['email' => 'avatar-check@example.com']);
    $user->assignRole(RoleEnum::USER->value);

    $this->actingAs($user)
        ->patch(route('member.profile.update'), profilePayload([
            'email' => $user->email,
            'avatar' => $file,
        ]))
        ->assertSessionHasErrors('avatar');

    expect($user->refresh()->avatar)->toBeNull()
        ->and(Storage::disk('public')->allFiles())->toBeEmpty();
})->with([
    'svg' => fn () => UploadedFile::fake()->create('logo.svg', 10, 'image/svg+xml'),
    'heic' => fn () => UploadedFile::fake()->create('photo.heic', 100, 'image/heic'),
    'pdf' => fn () => UploadedFile::fake()->create('doc.pdf', 100, 'application/pdf'),
    'over 2 MB' => fn () => UploadedFile::fake()->image('big.jpg')->size(3000),
]);
