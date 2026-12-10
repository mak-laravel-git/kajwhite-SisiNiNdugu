<?php

use App\Enums\RoleEnum;
use App\Models\MemberProfile;
use App\Models\NextOfKin;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);

    $this->profile = MemberProfile::factory()->create();
    $this->profile->user->assignRole(RoleEnum::USER->value);
    $this->member = $this->profile->user;
});

function kinPayload(array $overrides = []): array
{
    return array_merge(['name' => 'Neema Mwanga', 'relationship' => 'Sister', 'contactNumber' => '2401234567'], $overrides);
}

test('the page shows the member\'s own saved next of kin', function () {
    NextOfKin::factory()->create(['member_profile_id' => $this->profile->id, 'name' => 'Saved Kin', 'relationship' => 'Mother', 'phone' => '555-0100']);
    NextOfKin::factory()->create(['name' => 'Someone Else']);

    $this->actingAs($this->member)
        ->get(route('member.next-of-kin'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/next-of-kin')
            ->where('nextOfKin.name', 'Saved Kin')
            ->where('nextOfKin.relationship', 'Mother')
            ->where('nextOfKin.contactNumber', '555-0100'));
});

test('saving persists and survives a reload, keeping a single row', function () {
    NextOfKin::factory()->create(['member_profile_id' => $this->profile->id, 'name' => 'Old Name']);

    $this->actingAs($this->member)
        ->put(route('member.next-of-kin.update'), kinPayload(['name' => '  New Name  ']))
        ->assertRedirect();

    expect(NextOfKin::where('member_profile_id', $this->profile->id)->count())->toBe(1);

    $this->actingAs($this->member)
        ->get(route('member.next-of-kin'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('nextOfKin.name', 'New Name')
            ->where('nextOfKin.relationship', 'Sister')
            ->where('nextOfKin.contactNumber', '2401234567'));
});

test('saving creates the record when none exists yet', function () {
    $this->actingAs($this->member)->put(route('member.next-of-kin.update'), kinPayload())->assertSessionHasNoErrors();

    expect($this->profile->fresh()->nextOfKin->name)->toBe('Neema Mwanga');
});

test('invalid input is rejected', function (array $override, string $field) {
    $this->actingAs($this->member)
        ->put(route('member.next-of-kin.update'), kinPayload($override))
        ->assertSessionHasErrors($field);

    expect(NextOfKin::count())->toBe(0);
})->with([
    'blank name' => [['name' => '  '], 'name'],
    'bad relationship' => [['relationship' => 'Cousin'], 'relationship'],
    'missing phone' => [['contactNumber' => ''], 'contactNumber'],
]);

test('admins and guests cannot use the endpoints', function () {
    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    $this->actingAs($admin)->put(route('member.next-of-kin.update'), kinPayload())->assertForbidden();

    auth()->logout();

    $this->put(route('member.next-of-kin.update'), kinPayload())->assertRedirect(route('login'));
});

test('a member without a profile gets an empty form and cannot save', function () {
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::USER->value);

    $this->actingAs($user)
        ->get(route('member.next-of-kin'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('nextOfKin.name', ''));

    $this->actingAs($user)->put(route('member.next-of-kin.update'), kinPayload())->assertNotFound();
});

test('admin sees the updated next of kin on the member detail', function () {
    $this->actingAs($this->member)->put(route('member.next-of-kin.update'), kinPayload(['name' => 'Zawadi']));

    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    $this->actingAs($admin)
        ->get(route('admin.members.show', $this->profile))
        ->assertInertia(fn (Assert $page) => $page->where('member.nextOfKin.name', 'Zawadi'));
});
