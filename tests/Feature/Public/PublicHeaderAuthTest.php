<?php

use App\Enums\RoleEnum;
use App\Models\MemberProfile;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
});

test('guest visiting a public page has no authenticated user for the header', function () {
    $this->get('/about')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/about')
            ->where('auth.user', null)
            ->where('portal', null));
});

test('authenticated member visiting a public page shares profile data for the header dashboard link', function () {
    $user = User::factory()->create(['name' => 'Header Test Member']);
    $user->assignRole(RoleEnum::USER->value);
    MemberProfile::factory()->probationary()->create(['user_id' => $user->id]);

    $this->actingAs($user)
        ->get('/about')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/about')
            ->where('auth.user.name', 'Header Test Member')
            ->where('auth.user.email', $user->email)
            ->where('portal', 'member'));
});

test('authenticated admin visiting a public page shares admin portal for the header dashboard link', function () {
    $user = User::factory()->create(['name' => 'Header Test Admin']);
    $user->assignRole(RoleEnum::ADMIN->value);

    $this->actingAs($user)
        ->get('/about')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/about')
            ->where('auth.user.name', 'Header Test Admin')
            ->where('portal', 'admin'));
});
