<?php

use App\Enums\ChangeRequestStatusEnum;
use App\Enums\RoleEnum;
use App\Models\AdminActivity;
use App\Models\FamilyMember;
use App\Models\FamilyMemberChange;
use App\Models\MemberProfile;
use App\Models\MembershipChangeRequest;
use App\Models\NextOfKin;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);

    $this->profile = MemberProfile::factory()->create([
        'phone' => '2025550100',
        'state' => 'Maryland',
        'city' => 'Silver Spring',
    ]);
    $this->profile->user->update(['name' => 'Amina Hassan', 'email' => 'amina@example.com']);
    $this->profile->user->assignRole(RoleEnum::USER->value);

    NextOfKin::factory()->create([
        'member_profile_id' => $this->profile->id,
        'name' => 'Old Kin',
        'relationship' => 'Sister',
        'phone' => '555-0001',
    ]);

    $this->family = FamilyMember::factory()->create([
        'member_profile_id' => $this->profile->id,
        'name' => 'Old Child',
        'relationship' => 'child',
    ]);

    $this->changeRequest = MembershipChangeRequest::factory()->forProfile($this->profile)->create([
        'message' => 'Need updates',
        'proposed' => [
            'profile' => [
                'name' => 'Amina Updated',
                'email' => 'amina.new@example.com',
                'phone' => '2405550199',
                'country' => 'USA',
                'state' => 'Virginia',
                'city' => 'Arlington',
            ],
            'next_of_kin' => [
                'name' => 'New Kin',
                'relationship' => 'Brother',
                'contactNumber' => '3015550100',
            ],
            'family' => [
                'add' => [['name' => 'New Sister', 'relationship' => 'sister']],
                'update' => [[
                    'id' => (string) $this->family->id,
                    'name' => 'Renamed Child',
                    'relationship' => 'child',
                ]],
                'remove' => [],
            ],
        ],
    ]);
});

test('an admin can list and view pending change requests', function () {
    $this->actingAs($this->admin)
        ->get(route('admin.change-requests.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/change-requests/index')
            ->has('items', 1)
            ->where('items.0.id', (string) $this->changeRequest->id));

    $this->actingAs($this->admin)
        ->get(route('admin.change-requests.show', $this->changeRequest))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/change-requests/show')
            ->where('changeRequest.status', 'pending')
            ->has('changeRequest.current.profile')
            ->has('changeRequest.proposed.profile'));
});

test('an admin can apply a change request and write the proposed data', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.change-requests.apply', $this->changeRequest), [
            'notes' => 'Applied after review.',
        ])
        ->assertRedirect(route('admin.change-requests.show', $this->changeRequest));

    $this->changeRequest->refresh();
    $this->profile->refresh();
    $this->profile->user->refresh();
    $this->family->refresh();

    expect($this->changeRequest->status)->toBe(ChangeRequestStatusEnum::APPLIED)
        ->and($this->changeRequest->admin_response)->toBe('Applied after review.')
        ->and($this->changeRequest->reviewed_by)->toBe($this->admin->id)
        ->and($this->profile->user->name)->toBe('Amina Updated')
        ->and($this->profile->user->email)->toBe('amina.new@example.com')
        ->and($this->profile->phone)->toBe('+1 240-555-0199')
        ->and($this->profile->city)->toBe('Arlington')
        ->and($this->profile->nextOfKin->name)->toBe('New Kin')
        ->and($this->family->name)->toBe('Renamed Child')
        ->and($this->profile->familyMembers()->where('name', 'New Sister')->exists())->toBeTrue();

    expect(AdminActivity::where('action', 'Applied membership change request')->count())->toBe(1);
});

test('an admin can decline a change request without mutating member data', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.change-requests.decline', $this->changeRequest), [
            'notes' => 'Please clarify the phone number.',
        ])
        ->assertRedirect(route('admin.change-requests.show', $this->changeRequest));

    $this->changeRequest->refresh();
    $this->profile->refresh();

    expect($this->changeRequest->status)->toBe(ChangeRequestStatusEnum::DECLINED)
        ->and($this->changeRequest->admin_response)->toBe('Please clarify the phone number.')
        ->and($this->profile->phone)->toBe('+1 202-555-0100')
        ->and($this->profile->user->name)->toBe('Amina Hassan');

    expect(AdminActivity::where('action', 'Declined membership change request')->count())->toBe(1);
});

test('decline requires notes and apply is idempotent once resolved', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.change-requests.decline', $this->changeRequest), ['notes' => ''])
        ->assertSessionHasErrors('notes');

    $this->actingAs($this->admin)
        ->post(route('admin.change-requests.apply', $this->changeRequest), [])
        ->assertRedirect();

    $this->actingAs($this->admin)
        ->post(route('admin.change-requests.apply', $this->changeRequest), [])
        ->assertRedirect();

    expect(MembershipChangeRequest::where('status', ChangeRequestStatusEnum::APPLIED)->count())->toBe(1);
});

test('members cannot access admin change request routes', function () {
    $this->actingAs($this->profile->user)
        ->get(route('admin.change-requests.index'))
        ->assertForbidden();
});

test('the admin dashboard exposes pending change request count', function () {
    $this->actingAs($this->admin)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('pendingChangeRequestCount', 1));
});

test('the review page shows every earlier family change and earlier requests, newest first', function () {
    $this->travelTo(now()->subDays(30));
    FamilyMemberChange::factory()->create([
        'family_member_id' => $this->family->id,
        'member_profile_id' => $this->profile->id,
        'action' => FamilyMemberChange::ACTION_ADDED,
        'new_name' => 'First Name',
    ]);
    $this->travelTo(now()->addDays(10));
    FamilyMemberChange::factory()->create([
        'family_member_id' => $this->family->id,
        'member_profile_id' => $this->profile->id,
        'action' => FamilyMemberChange::ACTION_UPDATED,
        'source' => FamilyMemberChange::SOURCE_CHANGE_REQUEST,
        'old_name' => 'First Name',
        'new_name' => 'Second Name',
    ]);
    $this->travelTo(now()->addDays(10));
    FamilyMemberChange::factory()->create([
        'family_member_id' => $this->family->id,
        'member_profile_id' => $this->profile->id,
        'action' => FamilyMemberChange::ACTION_UPDATED,
        'source' => FamilyMemberChange::SOURCE_CHANGE_REQUEST,
        'old_name' => 'Second Name',
        'new_name' => 'Third Name',
    ]);
    $this->travelBack();

    $applied = MembershipChangeRequest::factory()->forProfile($this->profile)->applied($this->admin)->create();
    $declined = MembershipChangeRequest::factory()->forProfile($this->profile)->declined($this->admin)->create();

    // Someone else's history and requests must never leak in.
    $other = MemberProfile::factory()->create();
    $otherFamily = FamilyMember::factory()->create(['member_profile_id' => $other->id]);
    FamilyMemberChange::factory()->create(['family_member_id' => $otherFamily->id, 'member_profile_id' => $other->id]);
    MembershipChangeRequest::factory()->forProfile($other)->create();

    $this->actingAs($this->admin)
        ->get(route('admin.change-requests.show', $this->changeRequest))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('familyHistory', 3)
            ->where('familyHistory.0.newName', 'Third Name')
            ->where('familyHistory.0.oldName', 'Second Name')
            ->where('familyHistory.1.newName', 'Second Name')
            ->where('familyHistory.2.newName', 'First Name')
            ->has('previousRequests', 2)
            ->where('previousRequests', fn ($rows) => collect($rows)->pluck('id')->sort()->values()->all()
                === collect([(string) $applied->id, (string) $declined->id])->sort()->values()->all()));
});

test('the review page has empty history for a member with no earlier changes or requests', function () {
    $this->actingAs($this->admin)
        ->get(route('admin.change-requests.show', $this->changeRequest))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('familyHistory', [])
            ->where('previousRequests', []));
});
