<?php

use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\AdminActivity;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
});

function eligibilityAdmin(RoleEnum $role = RoleEnum::ADMIN): User
{
    $user = User::factory()->create();
    $user->assignRole($role->value);

    return $user;
}

function probationEndedProfile(array $attributes = [], string $name = 'Probation Done'): MemberProfile
{
    $user = User::factory()->create(['name' => $name]);
    $user->assignRole(RoleEnum::USER->value);

    return MemberProfile::factory()->probationary()->create([
        'user_id' => $user->id,
        'membership_number' => fake()->unique()->numberBetween(1, 9999),
        'probation_start_date' => now()->subDays(100),
        'probation_end_date' => now()->subDay(),
        ...$attributes,
    ]);
}

test('the eligibility list shows only probationary members by default', function () {
    $this->actingAs(eligibilityAdmin());

    $probation = probationEndedProfile(name: 'On Probation');
    MemberProfile::factory()->eligible()->create();
    MemberProfile::factory()->removed()->create();
    MemberProfile::factory()->create(); // pending

    $this->get(route('admin.membership-eligibility'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/membership-eligibility')
            ->has('items', 1)
            ->where('items.0.id', (string) $probation->id)
            ->where('items.0.status', 'probationary')
            ->where('items.0.probationComplete', true)
            ->where('pagination.total', 1));
});

test('search and pagination work on the eligibility list', function () {
    $this->actingAs(eligibilityAdmin());

    probationEndedProfile(name: 'Alpha Member');
    probationEndedProfile(name: 'Beta Member');

    $this->get(route('admin.membership-eligibility', ['search' => 'Alpha']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('items', 1)
            ->where('items.0.fullName', 'Alpha Member'));

    for ($i = 0; $i < 13; $i++) {
        probationEndedProfile(name: "Member {$i}");
    }

    $this->get(route('admin.membership-eligibility', ['page' => 2]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('pagination.currentPage', 2)
            ->where('pagination.total', 15));
});

test('mark eligible succeeds when probation ended and contributions are confirmed', function () {
    $this->actingAs($admin = eligibilityAdmin());
    $profile = probationEndedProfile(name: 'Ready Member');

    $this->post(route('admin.membership-eligibility.mark-eligible', $profile), [
        'contributionsConfirmed' => true,
        'notes' => 'All campaigns paid',
    ])->assertRedirect(route('admin.membership-eligibility'));

    $profile->refresh();

    expect($profile->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::ELIGIBLE)
        ->and($profile->reviewed_by)->toBe($admin->id)
        ->and($profile->admin_notes)->toBe('All campaigns paid')
        ->and(MembershipEvent::where('member_profile_id', $profile->id)->where('type', 'eligible')->count())->toBe(1)
        ->and(MembershipEvent::first()->reason)->toBe('contributions_verified_by_system')
        ->and(AdminActivity::where('action', 'Marked member eligible')->count())->toBe(1);
});

test('mark eligible is refused when probation has not ended', function () {
    $this->actingAs(eligibilityAdmin());
    $profile = MemberProfile::factory()->probationary()->create([
        'probation_start_date' => now()->subDays(10),
        'probation_end_date' => now()->addDays(80),
    ]);

    $this->post(route('admin.membership-eligibility.mark-eligible', $profile), [
        'contributionsConfirmed' => true,
    ])->assertSessionHasErrors('profile');

    expect($profile->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::PROBATIONARY)
        ->and(MembershipEvent::count())->toBe(0);
});

test('mark eligible requires contributions confirmation', function () {
    $this->actingAs(eligibilityAdmin());
    $profile = probationEndedProfile();

    $this->post(route('admin.membership-eligibility.mark-eligible', $profile), [
        'contributionsConfirmed' => false,
    ])->assertSessionHasErrors('contributionsConfirmed');

    $this->post(route('admin.membership-eligibility.mark-eligible', $profile), [])
        ->assertSessionHasErrors('contributionsConfirmed');

    expect($profile->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::PROBATIONARY);
});

test('mark eligible is refused for non-probationary statuses', function (string $state) {
    $this->actingAs(eligibilityAdmin());

    $profile = match ($state) {
        'pending' => MemberProfile::factory()->create(),
        'eligible' => MemberProfile::factory()->eligible()->create(),
        'overdue' => MemberProfile::factory()->overdue()->create(),
        'removed' => MemberProfile::factory()->removed()->create(),
        'terminated' => MemberProfile::factory()->eligible()->create([
            'membership_status' => MembershipStatusEnum::TERMINATED,
            'eligibility_status' => EligibilityStatusEnum::NOT_ELIGIBLE,
        ]),
        'rejected' => MemberProfile::factory()->rejected()->create(),
        default => throw new InvalidArgumentException($state),
    };

    $beforeMembership = $profile->membership_status;
    $beforeEligibility = $profile->eligibility_status;

    $this->post(route('admin.membership-eligibility.mark-eligible', $profile), [
        'contributionsConfirmed' => true,
    ]);

    expect($profile->refresh()->membership_status)->toBe($beforeMembership)
        ->and($profile->eligibility_status)->toBe($beforeEligibility)
        ->and(MembershipEvent::where('type', 'eligible')->count())->toBe(0);
})->with(['pending', 'eligible', 'overdue', 'removed', 'terminated', 'rejected']);

test('after marking eligible the member can open claims create with canSubmit true', function () {
    $this->actingAs(eligibilityAdmin());
    $profile = probationEndedProfile(name: 'Claim Ready');

    $this->post(route('admin.membership-eligibility.mark-eligible', $profile), [
        'contributionsConfirmed' => true,
    ])->assertRedirect();

    $profile->user->assignRole(RoleEnum::USER->value);

    $this->actingAs($profile->user)
        ->get(route('member.claims.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('canSubmit', true)
            ->where('blockedReason', null));
});

test('double mark eligible writes only one membership event', function () {
    $this->actingAs(eligibilityAdmin());
    $profile = probationEndedProfile();

    $this->post(route('admin.membership-eligibility.mark-eligible', $profile), [
        'contributionsConfirmed' => true,
    ]);
    $this->post(route('admin.membership-eligibility.mark-eligible', $profile), [
        'contributionsConfirmed' => true,
    ]);

    expect($profile->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::ELIGIBLE)
        ->and(MembershipEvent::where('type', 'eligible')->count())->toBe(1)
        ->and(AdminActivity::where('action', 'Marked member eligible')->count())->toBe(1);
});

test('remove sets removal fields, reapply date and writes an event', function () {
    $this->actingAs(eligibilityAdmin());
    $profile = probationEndedProfile(name: 'To Remove');

    $this->post(route('admin.membership-eligibility.remove', $profile), [
        'reason' => 'Missed a required campaign contribution.',
    ])->assertRedirect(route('admin.membership-eligibility', ['filter' => 'removed']));

    $profile->refresh();

    expect($profile->membership_status)->toBe(MembershipStatusEnum::REMOVED)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::NOT_ELIGIBLE)
        ->and($profile->removed_at)->not->toBeNull()
        ->and($profile->removal_reason)->toBe('Missed a required campaign contribution.')
        ->and($profile->reapplication_eligible_at->isSameDay(
            $profile->removed_at->copy()->addDays(MemberProfile::reapplicationWaitDays())
        ))->toBeTrue()
        ->and(MembershipEvent::where('type', 'removed')->count())->toBe(1)
        ->and(MembershipEvent::first()->reapply_after->equalTo($profile->reapplication_eligible_at))->toBeTrue()
        ->and(AdminActivity::where('action', 'Removed member')->count())->toBe(1);
});

test('remove requires a reason', function () {
    $this->actingAs(eligibilityAdmin());
    $profile = probationEndedProfile();

    $this->post(route('admin.membership-eligibility.remove', $profile), [
        'reason' => '',
    ])->assertSessionHasErrors('reason');

    expect($profile->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::PROBATIONARY);
});

test('removed members appear on the removed filter tab', function () {
    $this->actingAs(eligibilityAdmin());
    $removed = MemberProfile::factory()->removed()->create();
    probationEndedProfile();

    $this->get(route('admin.membership-eligibility', ['filter' => 'removed']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('items', 1)
            ->where('items.0.id', (string) $removed->id)
            ->where('filters.filter', 'removed'));
});

test('a member gets 403 on eligibility routes', function () {
    $member = User::factory()->create();
    $member->assignRole(RoleEnum::USER->value);
    $profile = probationEndedProfile();

    $this->actingAs($member)
        ->get(route('admin.membership-eligibility'))
        ->assertForbidden();

    $this->actingAs($member)
        ->post(route('admin.membership-eligibility.mark-eligible', $profile), [
            'contributionsConfirmed' => true,
        ])
        ->assertForbidden();

    $this->actingAs($member)
        ->post(route('admin.membership-eligibility.remove', $profile), [
            'reason' => 'Nope',
        ])
        ->assertForbidden();
});

test('guests are redirected to login from eligibility routes', function () {
    $profile = probationEndedProfile();

    $this->get(route('admin.membership-eligibility'))
        ->assertRedirect(route('login'));

    $this->post(route('admin.membership-eligibility.mark-eligible', $profile), [
        'contributionsConfirmed' => true,
    ])->assertRedirect(route('login'));

    $this->post(route('admin.membership-eligibility.remove', $profile), [
        'reason' => 'Missed contribution',
    ])->assertRedirect(route('login'));
});
