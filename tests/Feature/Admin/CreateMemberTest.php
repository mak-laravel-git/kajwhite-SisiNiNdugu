<?php

use App\Enums\EligibilityStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\JoiningFeeObligation;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\MemberAccountCreatedNotification;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
});

/**
 * @return array<string, mixed>
 */
function createMemberPayload(array $overrides = []): array
{
    return [
        'name' => 'Amina Hassan',
        'email' => 'amina@example.com',
        'phone' => '+1 202-555-4100',
        'country' => 'USA',
        'state' => 'Virginia',
        'city' => 'Arlington',
        'next_of_kin' => [
            'name' => 'Omar Hassan',
            'relationship' => 'Spouse',
            'phone' => '+1 202-555-4101',
        ],
        ...$overrides,
    ];
}

function adminForMemberCreate(RoleEnum $role = RoleEnum::ADMIN): User
{
    $user = User::factory()->create();
    $user->assignRole($role->value);

    return $user;
}

test('admin can create a pending member and an activation email is sent', function () {
    Notification::fake();

    $this->actingAs(adminForMemberCreate())
        ->post(route('admin.members.store'), createMemberPayload())
        ->assertRedirect();

    $user = User::where('email', 'amina@example.com')->firstOrFail();
    $profile = $user->memberProfile;

    expect($user->hasRole(RoleEnum::USER->value))->toBeTrue()
        ->and($profile)->not->toBeNull()
        ->and($profile->membership_status)->toBe(MembershipStatusEnum::PENDING_APPROVAL)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::NONE)
        ->and($profile->membership_number)->toBeNull()
        ->and($profile->phone)->toBe('+1 202-555-4100')
        ->and($profile->nextOfKin->name)->toBe('Omar Hassan')
        ->and($profile->nextOfKin->relationship)->toBe('Spouse')
        ->and($profile->joiningFeeObligation)->not->toBeNull()
        ->and($profile->joiningFeeObligation->amount_cents)->toBe(JoiningFeeObligation::AMOUNT_CENTS)
        ->and($profile->joiningFeeObligation->status)->toBe(JoiningFeeStatusEnum::UNPAID);

    Notification::assertSentTo($user, MemberAccountCreatedNotification::class, function (MemberAccountCreatedNotification $notification) {
        return filled($notification->temporaryPassword)
            && str_contains($notification->activationUrl, 'reset-password')
            && str_contains($notification->activationUrl, rawurlencode('amina@example.com'));
    });

    $this->get(route('admin.members.show', $profile))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/members/show')
            ->where('member.email', 'amina@example.com'));
});

test('admin create form page renders', function () {
    $this->actingAs(adminForMemberCreate())
        ->get(route('admin.members.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('admin/members/create'));
});

test('guests cannot create members', function () {
    $this->post(route('admin.members.store'), createMemberPayload())
        ->assertRedirect();

    expect(User::where('email', 'amina@example.com')->exists())->toBeFalse();
});

test('members cannot create members through the admin portal', function () {
    $member = User::factory()->create();
    $member->assignRole(RoleEnum::USER->value);

    $this->actingAs($member)
        ->post(route('admin.members.store'), createMemberPayload())
        ->assertForbidden();

    expect(User::where('email', 'amina@example.com')->exists())->toBeFalse();
});

test('duplicate email is rejected when creating a member', function () {
    User::factory()->create(['email' => 'amina@example.com']);

    $this->actingAs(adminForMemberCreate())
        ->from(route('admin.members.create'))
        ->post(route('admin.members.store'), createMemberPayload())
        ->assertRedirect(route('admin.members.create'))
        ->assertSessionHasErrors('email');

    expect(MemberProfile::count())->toBe(0);
});

test('required fields are validated when creating a member', function () {
    $this->actingAs(adminForMemberCreate())
        ->from(route('admin.members.create'))
        ->post(route('admin.members.store'), [])
        ->assertRedirect(route('admin.members.create'))
        ->assertSessionHasErrors([
            'name',
            'email',
            'phone',
            'country',
            'state',
            'city',
            'next_of_kin.name',
            'next_of_kin.relationship',
            'next_of_kin.phone',
        ]);
});

test('an invalid next of kin contact number is rejected when creating a member', function () {
    $payload = createMemberPayload();
    $payload['next_of_kin']['phone'] = '12';

    $this->actingAs(adminForMemberCreate())
        ->from(route('admin.members.create'))
        ->post(route('admin.members.store'), $payload)
        ->assertSessionHasErrors('next_of_kin.phone');
});
