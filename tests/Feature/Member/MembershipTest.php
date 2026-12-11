<?php

use App\Enums\RoleEnum;
use App\Models\MemberProfile;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
});

test('a probationary member sees status, number, approval and probation data', function () {
    $profile = MemberProfile::factory()->probationary()->create([
        'membership_number' => 42,
    ]);
    $profile->user->assignRole(RoleEnum::USER->value);

    $this->actingAs($profile->user)
        ->get(route('member.membership'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/membership')
            ->where('membership.hasProfile', true)
            ->where('membership.fullName', $profile->user->name)
            ->where('membership.membershipNumber', 42)
            ->where('membership.status', 'probationary')
            ->where('membership.membershipStatus', 'approved')
            ->where('membership.eligibilityStatus', 'probationary')
            ->where('membership.eligibility.isEligible', false)
            ->where('membership.eligibility.label', 'Probationary')
            ->has('membership.probation')
            ->where('membership.probation.active', true)
            ->where('membership.joiningFee', null)
            ->has('membership.timeline')
            ->where('membership.timeline.0.key', 'applied'));
});

test('a pending applicant sees no membership number', function () {
    $profile = MemberProfile::factory()->create();
    $profile->user->assignRole(RoleEnum::USER->value);

    $this->actingAs($profile->user)
        ->get(route('member.membership'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('membership.status', 'pending_approval')
            ->where('membership.membershipStatus', 'pending_approval')
            ->where('membership.eligibilityStatus', 'none')
            ->where('membership.membershipNumber', null)
            ->where('membership.approvedAt', null)
            ->where('membership.eligibility.label', 'Pending approval')
            ->has('membership.timeline', 1)
            ->where('membership.timeline.0.key', 'applied'));
});

test('a rejected applicant sees the rejection reason', function () {
    $profile = MemberProfile::factory()->rejected()->create();
    $profile->user->assignRole(RoleEnum::USER->value);

    $this->actingAs($profile->user)
        ->get(route('member.membership'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('membership.status', 'rejected')
            ->where('membership.membershipStatus', 'rejected')
            ->where('membership.eligibilityStatus', 'none')
            ->where('membership.rejectionReason', 'Application did not meet eligibility criteria at this time.')
            ->where('membership.eligibility.isEligible', false));
});

test('a removed member sees removal details, reapply date and timeline events', function () {
    $profile = MemberProfile::factory()->removed()->create();
    $profile->user->assignRole(RoleEnum::USER->value);

    $this->actingAs($profile->user)
        ->get(route('member.membership'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('membership.membershipStatus', 'removed')
            ->where('membership.eligibilityStatus', 'not_eligible')
            ->where('membership.removalReason', 'Missed a required campaign contribution.')
            ->where('membership.removedAt', $profile->removed_at->toIso8601String())
            ->where('membership.reapplicationEligibleAt', $profile->reapplication_eligible_at->toIso8601String())
            ->has('membership.timeline')
            ->where('membership.timeline', fn ($timeline) => collect($timeline)->contains(
                fn ($event) => ($event['key'] ?? null) === 'removed'
            )));
});

test('an eligible member is marked eligible', function () {
    $profile = MemberProfile::factory()->eligible()->create([
        'membership_number' => 7,
    ]);
    $profile->user->assignRole(RoleEnum::USER->value);

    $this->actingAs($profile->user)
        ->get(route('member.membership'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('membership.status', 'eligible')
            ->where('membership.membershipStatus', 'approved')
            ->where('membership.eligibilityStatus', 'eligible')
            ->where('membership.eligibility.isEligible', true)
            ->where('membership.eligibility.label', 'Eligible'));
});

test('admins and guests cannot open the membership page', function () {
    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    $this->actingAs($admin)->get(route('member.membership'))->assertForbidden();

    auth()->logout();

    $this->get(route('member.membership'))->assertRedirect(route('login'));
});

test('a member without a profile gets an empty membership shell', function () {
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::USER->value);

    $this->actingAs($user)
        ->get(route('member.membership'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('membership.hasProfile', false)
            ->where('membership.timeline', [])
            ->where('membership.eligibility.label', 'No membership record'));
});
