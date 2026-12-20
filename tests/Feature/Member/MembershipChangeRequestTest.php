<?php

use App\Enums\ChangeRequestStatusEnum;
use App\Enums\RoleEnum;
use App\Models\FamilyMember;
use App\Models\MemberProfile;
use App\Models\MembershipChangeRequest;
use App\Models\NextOfKin;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);

    $this->profile = MemberProfile::factory()->create([
        'phone' => '2025550100',
        'state' => 'Maryland',
        'city' => 'Silver Spring',
    ]);
    $this->profile->user->assignRole(RoleEnum::USER->value);
    $this->member = $this->profile->user;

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
});

function changePayload(array $overrides = []): array
{
    return array_merge([
        'message' => 'Please update my phone and next of kin.',
        'proposed' => [
            'profile' => [
                'phone' => '2405550199',
                'city' => 'Arlington',
                'state' => 'Virginia',
                'country' => 'USA',
            ],
            'next_of_kin' => [
                'name' => 'New Kin',
                'relationship' => 'Brother',
                'contactNumber' => '3015550100',
            ],
        ],
    ], $overrides);
}

test('a locked member can open change request pages', function () {
    $this->actingAs($this->member)
        ->get(route('member.change-requests.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/change-requests/index')
            ->where('canEditMembershipInfo', false));

    $this->actingAs($this->member)
        ->get(route('member.change-requests.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/change-requests/create')
            ->has('current.profile')
            ->has('current.nextOfKin')
            ->has('current.family'));
});

test('a locked member can submit a structured change request', function () {
    $this->actingAs($this->member)
        ->post(route('member.change-requests.store'), changePayload([
            'proposed' => [
                'profile' => [
                    'name' => 'Updated Name',
                    'email' => $this->member->email,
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
                    'add' => [['name' => 'New Sibling', 'relationship' => 'sister']],
                    'update' => [[
                        'id' => (string) $this->family->id,
                        'name' => 'Renamed Child',
                        'relationship' => 'child',
                    ]],
                    'remove' => [],
                ],
            ],
        ]))
        ->assertRedirect(route('member.change-requests.index'))
        ->assertSessionHasNoErrors();

    $request = MembershipChangeRequest::query()->sole();

    expect($request->status)->toBe(ChangeRequestStatusEnum::PENDING)
        ->and($request->member_profile_id)->toBe($this->profile->id)
        ->and($request->message)->toBe('Please update my phone and next of kin.')
        ->and($request->proposed['profile']['phone'])->toBe('+1 240-555-0199')
        ->and($request->proposed['family']['add'][0]['name'])->toBe('New Sibling');

    expect($this->profile->refresh()->phone)->toBe('+1 202-555-0100');

    $this->actingAs($this->member)
        ->get(route('member.change-requests.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/change-requests/index')
            ->has('requests', 1)
            ->where('requests.0.status', 'pending')
            ->where('requests.0.proposed.profile.phone', '+1 240-555-0199')
            ->where('requests.0.proposed.nextOfKin.name', 'New Kin')
            ->where('requests.0.proposed.family.add.0.name', 'New Sibling')
            ->where('pendingRequestId', $request->id));
});

test('a locked member can request an email change', function () {
    $newEmail = 'updated.'.$this->member->id.'@example.com';

    $this->actingAs($this->member)
        ->post(route('member.change-requests.store'), changePayload([
            'message' => 'Please update my login email.',
            'proposed' => [
                'profile' => [
                    'name' => $this->member->name,
                    'email' => $newEmail,
                    'phone' => '2025550100',
                    'country' => 'USA',
                    'state' => 'Maryland',
                    'city' => 'Silver Spring',
                ],
            ],
        ]))
        ->assertRedirect(route('member.change-requests.index'))
        ->assertSessionHasNoErrors();

    $request = MembershipChangeRequest::query()->sole();

    expect($request->status)->toBe(ChangeRequestStatusEnum::PENDING)
        ->and($request->proposed['profile']['email'])->toBe($newEmail);

    expect($this->member->fresh()->email)->not->toBe($newEmail);
});

test('a second pending change request is blocked', function () {
    MembershipChangeRequest::factory()->forProfile($this->profile)->create();

    $this->actingAs($this->member)
        ->post(route('member.change-requests.store'), changePayload())
        ->assertSessionHasErrors('message');

    expect(MembershipChangeRequest::count())->toBe(1);
});

test('a member who can still edit cannot submit a change request', function () {
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::USER->value);

    $this->actingAs($user)
        ->post(route('member.change-requests.store'), changePayload())
        ->assertForbidden();
});

test('guests cannot access change request endpoints', function () {
    $this->get(route('member.change-requests.index'))->assertRedirect(route('login'));
    $this->post(route('member.change-requests.store'), changePayload())->assertRedirect(route('login'));
});

test('a change request checks the proposed next of kin number and stores it tidily', function () {
    $payload = changePayload();
    $payload['proposed']['next_of_kin'] = ['name' => 'New Kin', 'relationship' => 'Brother', 'contactNumber' => 'abc'];

    $this->actingAs($this->member)
        ->post(route('member.change-requests.store'), $payload)
        ->assertSessionHasErrors('proposed.next_of_kin.contactNumber');

    $payload['proposed']['next_of_kin']['contactNumber'] = '(301) 555-0100';

    $this->actingAs($this->member)
        ->post(route('member.change-requests.store'), $payload)
        ->assertSessionHasNoErrors();

    expect(MembershipChangeRequest::query()->sole()->proposed['next_of_kin']['contactNumber'])->toBe('+1 301-555-0100');
});
