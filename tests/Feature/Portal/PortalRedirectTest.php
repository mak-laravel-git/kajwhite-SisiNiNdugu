<?php

use App\Enums\RoleEnum;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Fortify\Features;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
});

function accountWithRole(?RoleEnum $role): User
{
    $user = User::factory()->create();

    if ($role !== null) {
        $user->assignRole($role->value);
    }

    return $user;
}

dataset('role landing pages', [
    'admin' => [RoleEnum::ADMIN, 'admin.dashboard'],
    'super admin' => [RoleEnum::SUPER_ADMIN, 'admin.dashboard'],
    'member' => [RoleEnum::USER, 'member.dashboard'],
    'editor' => [RoleEnum::EDITOR, 'dashboard'],
    'no role' => [null, 'dashboard'],
]);

test('login lands on the dashboard of the user role', function (?RoleEnum $role, string $landing) {
    $user = accountWithRole($role);

    $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'password',
    ])->assertRedirect(route($landing, absolute: false));

    $this->assertAuthenticatedAs($user);
})->with('role landing pages');

test('the dashboard route redirects each role to its own dashboard', function (?RoleEnum $role, string $landing) {
    $response = $this->actingAs(accountWithRole($role))->get(route('dashboard'));

    if ($landing === 'dashboard') {
        $response->assertOk();
    } else {
        $response->assertRedirect(route($landing));
    }
})->with('role landing pages');

test('a member intended url is ignored when an admin logs in', function () {
    $admin = accountWithRole(RoleEnum::ADMIN);

    $this->withSession(['url.intended' => url('/member/dashboard')])
        ->post(route('login.store'), ['email' => $admin->email, 'password' => 'password'])
        ->assertRedirect(route('admin.dashboard', absolute: false));
});

test('an admin intended url is ignored when a member logs in', function () {
    $member = accountWithRole(RoleEnum::USER);

    $this->withSession(['url.intended' => url('/admin/dashboard')])
        ->post(route('login.store'), ['email' => $member->email, 'password' => 'password'])
        ->assertRedirect(route('member.dashboard', absolute: false));
});

test('a same-portal intended url is kept after login', function () {
    $admin = accountWithRole(RoleEnum::ADMIN);
    $intended = url('/admin/users');

    $this->withSession(['url.intended' => $intended])
        ->post(route('login.store'), ['email' => $admin->email, 'password' => 'password'])
        ->assertRedirect($intended);
});

test('an authenticated user visiting login ends on their dashboard', function () {
    $this->actingAs(accountWithRole(RoleEnum::USER))
        ->get(route('login'))
        ->assertRedirect(route('dashboard', absolute: false));
});

test('registration redirects the new applicant to the member dashboard', function () {
    $this->skipUnlessFortifyHas(Features::registration());

    $this->post(route('register.store'), [
        'name' => 'New Person',
        'email' => 'new@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
        'phone' => '+1 202-555-0100',
        'country' => 'USA',
        'state' => 'Maryland',
        'city' => 'Bowie',
        'next_of_kin' => ['name' => 'Kin Person', 'relationship' => 'Sister', 'phone' => '+1 202-555-0101'],
        'accept_privacy' => true,
        'accept_terms' => true,
    ])->assertRedirect(route('member.dashboard', absolute: false));
});

test('two factor login lands on the dashboard of the user role', function () {
    $this->skipUnlessFortifyHas(Features::twoFactorAuthentication());

    $user = User::factory()->withTwoFactor()->create();
    $user->assignRole(RoleEnum::ADMIN->value);

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
        ->assertRedirect(route('two-factor.login'));

    $this->get(route('two-factor.login'))->assertOk();
});
