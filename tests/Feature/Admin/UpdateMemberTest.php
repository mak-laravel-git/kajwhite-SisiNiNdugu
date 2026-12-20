<?php

use App\Enums\RoleEnum;
use App\Models\AdminActivity;
use App\Models\MemberProfile;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    $this->admin = User::factory()->create()->assignRole(RoleEnum::ADMIN->value);
    $this->profile = MemberProfile::factory()->create();
});

test('admin sees the edit page with the real member', function () {
    $this->actingAs($this->admin)
        ->get(route('admin.members.edit', $this->profile))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/members/edit')
            ->where('member.id', (string) $this->profile->id));
});

test('admin updates member details and the change is logged', function () {
    $this->actingAs($this->admin)
        ->put(route('admin.members.update', $this->profile), [
            'name' => 'Updated Name',
            'email' => 'updated@example.com',
            'phone' => '+1 202-555-0100',
            'state' => 'Maryland',
            'city' => 'Silver Spring',
            'admin_notes' => 'Checked by phone.',
        ])
        ->assertRedirect(route('admin.members.show', $this->profile));

    $profile = $this->profile->fresh();
    expect($profile->user->name)->toBe('Updated Name')
        ->and($profile->user->email)->toBe('updated@example.com')
        ->and($profile->state)->toBe('Maryland')
        ->and($profile->city)->toBe('Silver Spring')
        ->and($profile->admin_notes)->toBe('Checked by phone.');

    expect(AdminActivity::query()->where('action', 'Updated member details')->count())->toBe(1);
});

test('update rejects a duplicate email, an invalid state and a missing name', function () {
    $other = User::factory()->create();

    $this->actingAs($this->admin)
        ->put(route('admin.members.update', $this->profile), [
            'name' => '',
            'email' => $other->email,
            'state' => 'Texas',
        ])
        ->assertSessionHasErrors(['name', 'email', 'state']);
});

test('keeping the same email is allowed', function () {
    $this->actingAs($this->admin)
        ->put(route('admin.members.update', $this->profile), [
            'name' => 'Same Email',
            'email' => $this->profile->user->email,
        ])
        ->assertSessionDoesntHaveErrors();
});

test('non admins cannot open or submit the edit form', function () {
    $member = User::factory()->create()->assignRole(RoleEnum::USER->value);

    $this->actingAs($member)->get(route('admin.members.edit', $this->profile))->assertForbidden();
    $this->actingAs($member)->put(route('admin.members.update', $this->profile), [
        'name' => 'X', 'email' => 'x@example.com',
    ])->assertForbidden();
});

test('admin phone must be a valid number, may be left empty, and is saved tidily', function () {
    $payload = ['name' => 'Same Name', 'email' => 'same@example.com', 'state' => 'Maryland', 'city' => 'Bowie'];

    $this->actingAs($this->admin)
        ->put(route('admin.members.update', $this->profile), [...$payload, 'phone' => 'not a phone'])
        ->assertSessionHasErrors('phone');

    $this->put(route('admin.members.update', $this->profile), [...$payload, 'phone' => '2025559999'])
        ->assertSessionHasNoErrors();
    expect($this->profile->fresh()->phone)->toBe('+1 202-555-9999');

    $this->put(route('admin.members.update', $this->profile), [...$payload, 'phone' => ''])
        ->assertSessionHasNoErrors();
});
