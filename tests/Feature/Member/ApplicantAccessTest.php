<?php

use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\MemberProfile;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
});

/**
 * @return array{0: User, 1: MemberProfile}
 */
function pendingMemberUser(): array
{
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::USER->value);
    $profile = MemberProfile::factory()->create(['user_id' => $user->id]);

    return [$user, $profile];
}

/**
 * @return array{0: User, 1: MemberProfile}
 */
function approvedMemberUser(): array
{
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::USER->value);
    $profile = MemberProfile::factory()->probationary()->create([
        'user_id' => $user->id,
        'membership_number' => 42,
    ]);

    return [$user, $profile];
}

test('a pending applicant can open allowlisted member routes', function (string $route) {
    [$user] = pendingMemberUser();

    $this->actingAs($user)->get(route($route))->assertOk();
})->with([
    'member.dashboard',
    'member.profile',
    'member.family',
    'member.next-of-kin',
    'member.membership',
    'member.joining-fee',
    'member.change-requests.index',
    'member.change-requests.create',
    'member.settings',
    'member.security',
    'member.notifications',
]);

test('a pending applicant is redirected away from benefit routes', function (string $route) {
    [$user] = pendingMemberUser();

    $this->actingAs($user)
        ->get(route($route))
        ->assertRedirect(route('member.dashboard'));
})->with([
    'member.campaigns.index',
    'member.contributions',
    'member.outstanding',
    'member.payment-history',
    'member.receipts.index',
    'member.claims.index',
    'member.claims.create',
    'member.distributions.index',
    'member.announcements.index',
    'member.testimonials.index',
]);

test('a rejected applicant is redirected away from benefit routes', function () {
    [$user, $profile] = pendingMemberUser();
    $profile->update([
        'membership_status' => MembershipStatusEnum::REJECTED,
        'eligibility_status' => EligibilityStatusEnum::NONE,
    ]);

    $this->actingAs($user)
        ->get(route('member.claims.create'))
        ->assertRedirect(route('member.dashboard'));
});

test('a pending applicant cannot store a claim', function () {
    [$user] = pendingMemberUser();

    $this->actingAs($user)
        ->post(route('member.claims.store'), [
            'deceasedName' => 'Someone',
            'relationship' => 'spouse',
            'dateOfDeath' => now()->subDay()->toDateString(),
            'documents' => [],
        ])
        ->assertRedirect(route('member.dashboard'));
});

test('an approved member can open previously blocked benefit routes', function () {
    [$user] = approvedMemberUser();

    $this->actingAs($user)->get(route('member.campaigns.index'))->assertOk();
    $this->actingAs($user)->get(route('member.claims.index'))->assertOk();
    $this->actingAs($user)->get(route('member.claims.create'))->assertOk();
});

test('shared inertia props expose approved membership for members', function () {
    [$user] = approvedMemberUser();

    $this->actingAs($user)
        ->get(route('member.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('isApprovedMember', true)
            ->where('membershipStatus', 'approved')
            ->where('eligibilityStatus', 'probationary')
            ->where('canEditMembershipInfo', false));
});

test('shared inertia props mark pending applicants as not approved', function () {
    [$user] = pendingMemberUser();

    $this->actingAs($user)
        ->get(route('member.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('isApprovedMember', false)
            ->where('membershipStatus', 'pending_approval')
            ->where('eligibilityStatus', 'none')
            ->where('canEditMembershipInfo', false));
});
