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

test('a member sees only their own family on the page', function () {
    FamilyMember::factory()->create(['member_profile_id' => $this->profile->id, 'relationship' => 'spouse', 'name' => 'Asha Mwanga']);
    FamilyMember::factory()->create(['name' => 'Someone Else']);

    $this->actingAs($this->member)
        ->get(route('member.family'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/family')
            ->has('family', 1)
            ->where('family.0.name', 'Asha Mwanga')
            ->where('family.0.relationship', 'spouse'));
});

test('a member can add, edit and remove a family member', function () {
    $this->actingAs($this->member)
        ->post(route('member.family.store'), ['name' => '  Neema Mwanga ', 'relationship' => 'child'])
        ->assertRedirect();

    $row = $this->profile->familyMembers()->sole();
    expect($row->name)->toBe('Neema Mwanga')->and($row->relationship->value)->toBe('child');

    $this->actingAs($this->member)
        ->patch(route('member.family.update', $row), ['name' => 'Neema M.', 'relationship' => 'sister'])
        ->assertRedirect();

    expect($row->refresh()->name)->toBe('Neema M.')->and($row->relationship->value)->toBe('sister');

    $this->actingAs($this->member)
        ->delete(route('member.family.destroy', $row))
        ->assertRedirect();

    expect($this->profile->familyMembers()->count())->toBe(0);
});

test('a member may have several children but only one spouse, father and mother', function (string $relationship) {
    $this->actingAs($this->member)->post(route('member.family.store'), ['name' => 'First', 'relationship' => $relationship]);

    $this->actingAs($this->member)
        ->post(route('member.family.store'), ['name' => 'Second', 'relationship' => $relationship])
        ->assertSessionHasErrors('relationship');

    expect($this->profile->familyMembers()->count())->toBe(1);
})->with(['spouse', 'father', 'mother']);

test('several children, brothers and sisters are allowed', function (string $relationship) {
    $this->actingAs($this->member)->post(route('member.family.store'), ['name' => 'First', 'relationship' => $relationship])->assertSessionHasNoErrors();
    $this->actingAs($this->member)->post(route('member.family.store'), ['name' => 'Second', 'relationship' => $relationship])->assertSessionHasNoErrors();

    expect($this->profile->familyMembers()->count())->toBe(2);
})->with(['child', 'brother', 'sister']);

test('the same name cannot be added twice under one relationship', function () {
    $this->actingAs($this->member)->post(route('member.family.store'), ['name' => 'Juma', 'relationship' => 'brother']);

    $this->actingAs($this->member)
        ->post(route('member.family.store'), ['name' => 'JUMA', 'relationship' => 'brother'])
        ->assertSessionHasErrors('relationship');
});

test('invalid input is rejected', function (array $payload, string $field) {
    $this->actingAs($this->member)
        ->post(route('member.family.store'), $payload)
        ->assertSessionHasErrors($field);

    expect(FamilyMember::count())->toBe(0);
})->with([
    'blank name' => [['name' => '   ', 'relationship' => 'child'], 'name'],
    'missing name' => [['relationship' => 'child'], 'name'],
    'unknown relationship' => [['name' => 'Ali', 'relationship' => 'cousin'], 'relationship'],
    'missing relationship' => [['name' => 'Ali'], 'relationship'],
]);

test('a member cannot edit or remove another member\'s family', function () {
    $other = FamilyMember::factory()->create(['name' => 'Keep Me', 'relationship' => 'child']);

    $this->actingAs($this->member)
        ->patch(route('member.family.update', $other), ['name' => 'Hacked', 'relationship' => 'child'])
        ->assertNotFound();

    $this->actingAs($this->member)
        ->delete(route('member.family.destroy', $other))
        ->assertNotFound();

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

test('family saved at registration shows up and admin sees member edits', function () {
    $this->actingAs($this->member)->post(route('member.family.store'), ['name' => 'Zawadi', 'relationship' => 'mother']);

    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    $this->actingAs($admin)
        ->get(route('admin.members.show', $this->profile))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('member.family.0.name', 'Zawadi'));
});
