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
    return array_merge(['name' => 'Neema Mwanga', 'relationship' => 'Sister', 'contactNumber' => '2402345678'], $overrides);
}

test('the page shows the member\'s own saved next of kin as view-only', function () {
    NextOfKin::factory()->create(['member_profile_id' => $this->profile->id, 'name' => 'Saved Kin', 'relationship' => 'Mother', 'phone' => '555-0100']);
    NextOfKin::factory()->create(['name' => 'Someone Else']);

    $this->actingAs($this->member)
        ->get(route('member.next-of-kin'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/next-of-kin')
            ->where('nextOfKin.name', 'Saved Kin')
            ->where('nextOfKin.relationship', 'Mother')
            ->where('nextOfKin.contactNumber', '555-0100')
            ->where('canEditMembershipInfo', false));
});

test('a pending applicant cannot update next of kin', function () {
    NextOfKin::factory()->create([
        'member_profile_id' => $this->profile->id,
        'name' => 'Old Name',
        'relationship' => 'Brother',
        'phone' => '555-0001',
    ]);

    $this->actingAs($this->member)
        ->put(route('member.next-of-kin.update'), kinPayload(['name' => 'New Name']))
        ->assertForbidden();

    expect($this->profile->fresh()->nextOfKin->name)->toBe('Old Name')
        ->and(NextOfKin::where('member_profile_id', $this->profile->id)->count())->toBe(1);
});

test('an approved member cannot update next of kin', function () {
    $profile = MemberProfile::factory()->probationary()->create(['membership_number' => 9]);
    $profile->user->assignRole(RoleEnum::USER->value);
    NextOfKin::factory()->create([
        'member_profile_id' => $profile->id,
        'name' => 'Approved Kin',
        'relationship' => 'Spouse',
        'phone' => '555-0099',
    ]);

    $this->actingAs($profile->user)
        ->get(route('member.next-of-kin'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('canEditMembershipInfo', false));

    $this->actingAs($profile->user)
        ->put(route('member.next-of-kin.update'), kinPayload())
        ->assertForbidden();

    expect($profile->fresh()->nextOfKin->name)->toBe('Approved Kin');
});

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
        ->assertInertia(fn (Assert $page) => $page
            ->where('nextOfKin.name', '')
            ->where('canEditMembershipInfo', true));

    $this->actingAs($user)->put(route('member.next-of-kin.update'), kinPayload())->assertNotFound();
});

test('admin sees the next of kin on the member detail', function () {
    NextOfKin::factory()->create([
        'member_profile_id' => $this->profile->id,
        'name' => 'Zawadi',
        'relationship' => 'Sister',
        'phone' => '2401234567',
    ]);

    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    $this->actingAs($admin)
        ->get(route('admin.members.show', $this->profile))
        ->assertInertia(fn (Assert $page) => $page->where('member.nextOfKin.name', 'Zawadi'));
});

test('normalizes a next of kin phone when it is saved', function () {
    $kin = NextOfKin::factory()->create(['phone' => '2025550100']);

    expect($kin->fresh()->phone)->toBe('+1 202-555-0100');
});
