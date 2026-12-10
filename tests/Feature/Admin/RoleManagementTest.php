<?php

use App\Enums\RoleEnum;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::SUPER_ADMIN->value);
});

test('roles management routes are blocked', function (string $method, string $route, array $params = []) {
    $this->actingAs($this->admin)
        ->{$method}(route($route, $params))
        ->assertForbidden();
})->with([
    'index' => ['get', 'admin.roles.index'],
    'create' => ['get', 'admin.roles.create'],
    'store' => ['post', 'admin.roles.store'],
]);

test('role edit update and destroy routes are blocked', function () {
    $role = Role::create(['name' => 'temp-block', 'guard_name' => 'web']);

    $this->actingAs($this->admin)
        ->get(route('admin.roles.edit', $role))
        ->assertForbidden();

    $this->actingAs($this->admin)
        ->put(route('admin.roles.update', $role), ['name' => 'temp-block', 'permissions' => []])
        ->assertForbidden();

    $this->actingAs($this->admin)
        ->delete(route('admin.roles.destroy', $role))
        ->assertForbidden();

    expect(Role::find($role->id))->not->toBeNull();
});
