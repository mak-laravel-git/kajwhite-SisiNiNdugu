<?php

use App\Enums\RoleEnum;
use App\Models\FamilyMember;
use App\Models\MemberProfile;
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

test('a member sees only their own family on the page as view-only', function () {
    FamilyMember::factory()->create(['member_profile_id' => $this->profile->id, 'relationship' => 'spouse', 'name' => 'Asha Mwanga']);
    FamilyMember::factory()->create(['name' => 'Someone Else']);

    $this->actingAs($this->member)
        ->get(route('member.family'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/family')
            ->has('family', 1)
            ->where('family.0.name', 'Asha Mwanga')
            ->where('family.0.relationship', 'spouse')
            ->where('canEditMembershipInfo', false));
});

test('a pending applicant cannot add, edit, or remove family members', function () {
    $row = FamilyMember::factory()->create([
        'member_profile_id' => $this->profile->id,
        'name' => 'Neema Mwanga',
        'relationship' => 'child',
    ]);

    $this->actingAs($this->member)
        ->post(route('member.family.store'), ['name' => 'New Child', 'relationship' => 'child'])
        ->assertForbidden();

    $this->actingAs($this->member)
        ->patch(route('member.family.update', $row), ['name' => 'Neema M.', 'relationship' => 'sister'])
        ->assertForbidden();

    $this->actingAs($this->member)
        ->delete(route('member.family.destroy', $row))
        ->assertForbidden();

    expect($this->profile->familyMembers()->count())->toBe(1)
        ->and($row->refresh()->name)->toBe('Neema Mwanga')
        ->and($row->relationship->value)->toBe('child');
});

test('an approved member cannot mutate family information', function () {
    $profile = MemberProfile::factory()->probationary()->create(['membership_number' => 7]);
    $profile->user->assignRole(RoleEnum::USER->value);
    $row = FamilyMember::factory()->create([
        'member_profile_id' => $profile->id,
        'name' => 'Keep Me',
        'relationship' => 'sister',
    ]);

    $this->actingAs($profile->user)
        ->get(route('member.family'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('canEditMembershipInfo', false));

    $this->actingAs($profile->user)
        ->post(route('member.family.store'), ['name' => 'Nope', 'relationship' => 'child'])
        ->assertForbidden();

    $this->actingAs($profile->user)
        ->delete(route('member.family.destroy', $row))
        ->assertForbidden();

    expect($profile->familyMembers()->count())->toBe(1);
});

test('a member cannot edit or remove another member\'s family', function () {
    $other = FamilyMember::factory()->create(['name' => 'Keep Me', 'relationship' => 'child']);

    $this->actingAs($this->member)
        ->patch(route('member.family.update', $other), ['name' => 'Hacked', 'relationship' => 'child'])
        ->assertForbidden();

    $this->actingAs($this->member)
        ->delete(route('member.family.destroy', $other))
        ->assertForbidden();

    expect($other->refresh()->name)->toBe('Keep Me');
});

test('admins and guests cannot use the family endpoints', function () {
    $row = FamilyMember::factory()->create(['member_profile_id' => $this->profile->id]);
    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    $this->actingAs($admin)->post(route('member.family.store'), ['name' => 'X', 'relationship' => 'child'])->assertForbidden();
    $this->actingAs($admin)->delete(route('member.family.destroy', $row))->assertForbidden();

    auth()->logout();

    $this->post(route('member.family.store'), ['name' => 'X', 'relationship' => 'child'])->assertRedirect(route('login'));
    expect($row->fresh())->not->toBeNull();
});

test('family saved at registration shows up for admin', function () {
    FamilyMember::factory()->create([
        'member_profile_id' => $this->profile->id,
        'name' => 'Zawadi',
        'relationship' => 'mother',
    ]);

    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    $this->actingAs($admin)
        ->get(route('admin.members.show', $this->profile))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('member.family.0.name', 'Zawadi'));
});
