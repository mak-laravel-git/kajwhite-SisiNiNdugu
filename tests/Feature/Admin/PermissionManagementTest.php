<?php

use App\Enums\RoleEnum;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::SUPER_ADMIN->value);
});

test('permissions index is blocked', function () {
    $this->actingAs($this->admin)
        ->get(route('admin.permissions.index'))
        ->assertForbidden();
});

test('permissions export is blocked', function () {
    $this->actingAs($this->admin)
        ->get(route('admin.permissions.export', ['format' => 'csv']))
        ->assertForbidden();
});
