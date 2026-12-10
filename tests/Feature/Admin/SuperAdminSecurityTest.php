<?php

use App\Enums\RoleEnum;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);

    // A privileged but non-super-admin actor (the `admin` role has full user CRUD).
    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);

    $this->superAdmin = User::factory()->create();
    $this->superAdmin->assignRole(RoleEnum::SUPER_ADMIN->value);
});

function makeSuperAdmin(): User
{
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::SUPER_ADMIN->value);

    return $user;
}

// ── Create always assigns admin (never super-admin from this UI) ────────────

test('posting super-admin roles on create still assigns only admin', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.users.store'), [
            'name' => 'Sneaky',
            'email' => 'sneaky@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'roles' => [RoleEnum::SUPER_ADMIN->value],
        ])
        ->assertRedirect(route('admin.users.index'));

    $created = User::where('email', 'sneaky@example.com')->sole();

    expect($created->hasRole(RoleEnum::ADMIN->value))->toBeTrue()
        ->and($created->isSuperAdmin())->toBeFalse()
        ->and(User::role(RoleEnum::SUPER_ADMIN->value)->count())->toBe(1);
});

test('even a super-admin create assigns only the admin role', function () {
    $this->actingAs($this->superAdmin)
        ->post(route('admin.users.store'), [
            'name' => 'New Super',
            'email' => 'newsuper@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'roles' => [RoleEnum::SUPER_ADMIN->value],
        ])
        ->assertRedirect(route('admin.users.index'));

    expect(User::where('email', 'newsuper@example.com')->sole()->isSuperAdmin())
        ->toBeFalse()
        ->and(User::where('email', 'newsuper@example.com')->sole()->hasRole(RoleEnum::ADMIN->value))
        ->toBeTrue();
});

// ── Acting on super-admin accounts ──────────────────────────────────────────

test('a non super-admin cannot open the edit page of a super-admin', function () {
    $this->actingAs($this->admin)
        ->get(route('admin.users.edit', $this->superAdmin))
        ->assertForbidden();
});

test('a non super-admin cannot update a super-admin', function () {
    $this->actingAs($this->admin)
        ->put(route('admin.users.update', $this->superAdmin), [
            'name' => 'Hijacked',
            'email' => $this->superAdmin->email,
        ])
        ->assertForbidden();

    expect($this->superAdmin->fresh()->name)->not->toBe('Hijacked');
});

test('a non super-admin cannot delete a super-admin', function () {
    $this->actingAs($this->admin)
        ->delete(route('admin.users.destroy', $this->superAdmin))
        ->assertForbidden();

    expect(User::find($this->superAdmin->id))->not->toBeNull();
});

test('a super-admin can delete another super-admin when another portal admin remains', function () {
    $other = makeSuperAdmin();

    $this->actingAs($this->superAdmin)
        ->delete(route('admin.users.destroy', $other))
        ->assertRedirect();

    expect(User::find($other->id))->toBeNull();
});

// ── Role preservation on update ─────────────────────────────────────────────

test('update ignores posted roles and preserves the super-admin role', function () {
    $this->actingAs($this->superAdmin)
        ->put(route('admin.users.update', $this->superAdmin), [
            'name' => $this->superAdmin->name,
            'email' => $this->superAdmin->email,
            'roles' => [RoleEnum::ADMIN->value],
        ])
        ->assertRedirect(route('admin.users.index'));

    expect($this->superAdmin->fresh()->isSuperAdmin())->toBeTrue();
});

// ── Last portal admin / last super-admin invariants ─────────────────────────

test('the last super-admin cannot be deleted', function () {
    // Keep a separate admin so PortalAdmin::isLast is false; SuperAdmin::isLast is true.
    $this->actingAs($this->superAdmin)
        ->delete(route('admin.users.destroy', $this->superAdmin))
        ->assertRedirect();

    expect(User::find($this->superAdmin->id))->not->toBeNull();
});

test('the last portal admin cannot be deleted even by a super-admin', function () {
    $this->admin->delete();

    expect(User::role([RoleEnum::ADMIN->value, RoleEnum::SUPER_ADMIN->value])->count())->toBe(1);

    $this->actingAs($this->superAdmin)
        ->delete(route('admin.users.destroy', $this->superAdmin))
        ->assertRedirect();

    expect(User::find($this->superAdmin->id))->not->toBeNull();
});
