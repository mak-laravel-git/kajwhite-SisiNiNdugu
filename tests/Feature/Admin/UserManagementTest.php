<?php

use App\Enums\RoleEnum;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::SUPER_ADMIN->value);
});

test('guests cannot access user management', function () {
    $this->get(route('admin.users.index'))->assertRedirect(route('login'));
});

test('users without permission are forbidden', function () {
    $plain = User::factory()->create();

    $this->actingAs($plain)->get(route('admin.users.index'))->assertForbidden();
});

test('super admin can view the administrators list', function () {
    $this->actingAs($this->admin)
        ->get(route('admin.users.index'))
        ->assertOk()
        ->assertInertia(
            fn (Assert $page) => $page
                ->component('admin/users/index')
                ->has('users.data')
                ->has('portalAdminCount')
                ->missing('roles')
                ->missing('stats')
        );
});

test('the administrators index excludes member accounts', function () {
    $member = User::factory()->create(['email' => 'member-only@example.com']);
    $member->assignRole(RoleEnum::USER->value);

    $this->actingAs($this->admin)
        ->get(route('admin.users.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/users/index')
            ->has('users.data', 1)
            ->where('users.data.0.email', $this->admin->email));
});

test('a created administrator always receives the admin role', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.users.store'), [
            'name' => 'Jane Doe',
            'email' => 'jane@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'roles' => [RoleEnum::SUPER_ADMIN->value, RoleEnum::EDITOR->value],
        ])
        ->assertRedirect(route('admin.users.index'));

    $user = User::where('email', 'jane@example.com')->sole();

    expect($user->name)->toBe('Jane Doe')
        ->and($user->hasRole(RoleEnum::ADMIN->value))->toBeTrue()
        ->and($user->hasRole(RoleEnum::SUPER_ADMIN->value))->toBeFalse()
        ->and($user->hasRole(RoleEnum::EDITOR->value))->toBeFalse()
        ->and(Hash::check('password123', $user->password))->toBeTrue();
});

test('creating a user validates required fields', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.users.store'), [
            'name' => '',
            'email' => 'not-an-email',
            'password' => 'short',
            'password_confirmation' => 'short',
        ])
        ->assertSessionHasErrors(['name', 'email', 'password']);

    expect(User::where('email', 'not-an-email')->exists())->toBeFalse();
});

test('creating a user requires matching password confirmation', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.users.store'), [
            'name' => 'Mismatch',
            'email' => 'mismatch@example.com',
            'password' => 'password123',
            'password_confirmation' => 'different123',
        ])
        ->assertSessionHasErrors('password');

    expect(User::where('email', 'mismatch@example.com')->exists())->toBeFalse();
});

test('the email must be unique', function () {
    User::factory()->create(['email' => 'taken@example.com']);

    $this->actingAs($this->admin)
        ->post(route('admin.users.store'), [
            'name' => 'Dupe',
            'email' => 'taken@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])
        ->assertSessionHasErrors('email');
});

test('updating an administrator preserves existing roles', function () {
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::ADMIN->value);

    $this->actingAs($this->admin)
        ->put(route('admin.users.update', $user), [
            'name' => 'Renamed',
            'email' => $user->email,
            'password' => '',
            'password_confirmation' => '',
            'roles' => [RoleEnum::EDITOR->value],
        ])
        ->assertRedirect(route('admin.users.index'));

    $user->refresh();

    expect($user->name)->toBe('Renamed')
        ->and($user->hasRole(RoleEnum::ADMIN->value))->toBeTrue()
        ->and($user->hasRole(RoleEnum::EDITOR->value))->toBeFalse();
});

test('updating without a password keeps the current one', function () {
    $user = User::factory()->create(['password' => 'secret-pass']);
    $user->assignRole(RoleEnum::ADMIN->value);

    $this->actingAs($this->admin)
        ->put(route('admin.users.update', $user), [
            'name' => $user->name,
            'email' => $user->email,
            'password' => '',
            'password_confirmation' => '',
        ])
        ->assertRedirect();

    expect(Hash::check('secret-pass', $user->fresh()->password))->toBeTrue();
});

test('an administrator can be deleted when another portal admin remains', function () {
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::ADMIN->value);

    $this->actingAs($this->admin)
        ->delete(route('admin.users.destroy', $user))
        ->assertRedirect();

    expect(User::find($user->id))->toBeNull();
});

test('the last portal admin cannot be deleted', function () {
    // Only $this->admin is a portal admin.
    $this->actingAs($this->admin)
        ->delete(route('admin.users.destroy', $this->admin))
        ->assertRedirect();

    expect(User::find($this->admin->id))->not->toBeNull();
});
