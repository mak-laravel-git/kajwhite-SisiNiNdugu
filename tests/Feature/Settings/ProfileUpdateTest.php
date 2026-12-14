<?php

use App\Enums\RoleEnum;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;

test('profile page is displayed', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->get(route('profile.edit'));

    $response->assertOk();
});

test('profile information can be updated', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Test User',
            'email' => 'test@example.com',
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('profile.edit'));

    $user->refresh();

    expect($user->name)->toBe('Test User');
    expect($user->email)->toBe('test@example.com');
    expect($user->email_verified_at)->toBeNull();
});

test('email verification status is unchanged when the email address is unchanged', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Test User',
            'email' => $user->email,
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('profile.edit'));

    expect($user->refresh()->email_verified_at)->not->toBeNull();
});

test('accounts cannot be deleted from settings', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->delete('/settings/profile', ['password' => 'password'])
        ->assertMethodNotAllowed();

    expect($user->fresh())->not->toBeNull();
});

test('members cannot change their name or email outside the member profile', function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    $member = User::factory()->create()->assignRole(RoleEnum::USER->value);

    $this->actingAs($member)
        ->get(route('profile.edit'))
        ->assertRedirect(route('member.profile'));

    $this->actingAs($member)
        ->patch(route('profile.update'), ['name' => 'Changed', 'email' => 'changed@example.com'])
        ->assertForbidden();

    expect($member->refresh()->name)->not->toBe('Changed')
        ->and($member->email)->not->toBe('changed@example.com');
});

test('portal admins edit their profile here', function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    $admin = User::factory()->create()->assignRole(RoleEnum::ADMIN->value);

    $this->actingAs($admin)->get(route('profile.edit'))->assertOk();

    $this->actingAs($admin)
        ->patch(route('profile.update'), ['name' => 'New Admin Name', 'email' => $admin->email])
        ->assertSessionHasNoErrors();

    expect($admin->refresh()->name)->toBe('New Admin Name');
});
