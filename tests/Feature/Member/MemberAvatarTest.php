<?php

use App\Enums\RoleEnum;
use App\Models\MemberProfile;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Storage::fake('public');
});

/**
 * @return array{0: User, 1: MemberProfile}
 */
function avatarMemberWithProfile(): array
{
    $profile = MemberProfile::factory()->probationary()->create([
        'membership_number' => 77,
    ]);
    $profile->user->assignRole(RoleEnum::USER->value);

    return [$profile->user, $profile];
}

test('a member with a locked profile can upload an avatar', function () {
    [$user] = avatarMemberWithProfile();
    $originalName = $user->name;

    $this->actingAs($user)
        ->post(route('member.profile.avatar'), [
            'avatar' => UploadedFile::fake()->image('member-photo.jpg'),
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $user->refresh();

    expect($user->avatar)->not->toBeNull()
        ->and($user->name)->toBe($originalName);

    Storage::disk('public')->assertExists($user->avatar);
});

test('a member with a locked profile can remove an avatar', function () {
    [$user] = avatarMemberWithProfile();
    $path = UploadedFile::fake()->image('old.jpg')->store('avatars', 'public');
    $user->update(['avatar' => $path]);

    $this->actingAs($user)
        ->post(route('member.profile.avatar'), [
            'remove_avatar' => true,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $user->refresh();

    expect($user->avatar)->toBeNull();
    Storage::disk('public')->assertMissing($path);
});

test('avatar update rejects empty requests', function () {
    [$user] = avatarMemberWithProfile();

    $this->actingAs($user)
        ->post(route('member.profile.avatar'), [])
        ->assertSessionHasErrors('avatar');
});

test('a locked member still cannot patch other profile fields', function () {
    [$user, $profile] = avatarMemberWithProfile();
    $originalName = $user->name;
    $originalPhone = $profile->phone;

    $this->actingAs($user)
        ->patch(route('member.profile.update'), [
            'name' => 'Should Not Save',
            'email' => $user->email,
            'phone' => '3015559999',
            'country' => 'USA',
            'state' => 'Virginia',
            'city' => 'Arlington',
        ])
        ->assertForbidden();

    expect($user->refresh()->name)->toBe($originalName)
        ->and($profile->refresh()->phone)->toBe($originalPhone);
});

test('guests and admins cannot update member avatars', function () {
    [$user] = avatarMemberWithProfile();

    $this->post(route('member.profile.avatar'), [
        'avatar' => UploadedFile::fake()->image('guest.jpg'),
    ])->assertRedirect(route('login'));

    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    $this->actingAs($admin)
        ->post(route('member.profile.avatar'), [
            'avatar' => UploadedFile::fake()->image('admin.jpg'),
        ])
        ->assertForbidden();

    expect($user->refresh()->avatar)->toBeNull();
});
