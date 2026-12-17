<?php

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\EligibilityStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use App\Models\User;
use App\Notifications\MemberAccountCreatedNotification;
use App\Notifications\MembershipStatusNotification;
use App\Services\CampaignPublicationService;
use App\Services\JoiningFeeService;
use App\Services\MembershipApprovalService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    config(['snn.probation_days' => 90, 'snn.reapplication_wait_days' => 90, 'snn.suspension_grace_days' => 7]);
    Storage::fake('local');
    Notification::fake();

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

/**
 * @param  array<string, mixed>  $attributes
 */
function lifecycleMember(string $state = 'eligible', array $attributes = []): MemberProfile
{
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::USER->value);

    return MemberProfile::factory()->{$state}()->create(['user_id' => $user->id, ...$attributes]);
}

function lifecycleObligation(MemberProfile $profile, int $dueInDays, CampaignObligationStatusEnum $status = CampaignObligationStatusEnum::Unpaid): CampaignObligation
{
    return CampaignObligation::factory()->create([
        'campaign_id' => Campaign::factory()->published()->create(['due_at' => now()->addDays($dueInDays)->endOfDay()->startOfSecond()])->id,
        'member_profile_id' => $profile->id,
        'amount_due_cents' => 2000,
        'status' => $status,
    ]);
}

/**
 * @return array<string, mixed>
 */
function reapplyPayload(array $overrides = []): array
{
    return [
        'name' => 'Returning Member',
        'phone' => '+1 202-555-4100',
        'country' => 'USA',
        'state' => 'Virginia',
        'city' => 'Arlington',
        'next_of_kin' => ['name' => 'Omar Hassan', 'relationship' => 'Spouse', 'phone' => '+1 202-555-4101'],
        'children' => ['Zara'],
        'accept_privacy' => true,
        'accept_terms' => true,
        ...$overrides,
    ];
}

function removedMember(int $removedDaysAgo = 100, int $number = 77): MemberProfile
{
    return lifecycleMember('removed', [
        'membership_number' => $number,
        'removed_at' => now()->subDays($removedDaysAgo),
        'reapplication_eligible_at' => now()->subDays($removedDaysAgo)->addDays(90),
    ]);
}

test('a removed member cannot reapply early, with money unsettled, or once terminated', function () {
    $early = removedMember(10);
    $owing = removedMember(number: 78);
    lifecycleObligation($owing, -100, CampaignObligationStatusEnum::Submitted);
    $terminated = lifecycleMember('eligible', ['membership_status' => MembershipStatusEnum::TERMINATED]);

    foreach ([$early, $owing, lifecycleMember()] as $profile) {
        $this->actingAs($profile->user)->get(route('member.reapply'))->assertRedirect(route('member.membership'));
        $this->actingAs($profile->user)->post(route('member.reapply.store'), reapplyPayload())
            ->assertSessionHasErrors('reapply');
    }

    // A terminated member is signed out before reaching any member page.
    $this->actingAs($terminated->user)->get(route('member.reapply'))->assertRedirect(route('login'));
    $this->assertGuest();
});

test('reapplying keeps the account, number and history and charges a new fee', function () {
    $profile = removedMember();
    $firstFee = app(JoiningFeeService::class)->createUnpaid($profile);

    $this->actingAs($profile->user)
        ->get(route('member.reapply'))
        ->assertInertia(fn (Assert $page) => $page->component('member/reapply'));

    $this->actingAs($profile->user)
        ->post(route('member.reapply.store'), reapplyPayload())
        ->assertRedirect(route('member.joining-fee'));

    $profile->refresh();

    expect($profile->membership_status)->toBe(MembershipStatusEnum::PENDING_APPROVAL)
        ->and($profile->membership_number)->toBe(77)
        ->and($profile->familyMembers()->pluck('name')->all())->toBe(['Zara'])
        ->and($profile->joiningFeeObligation->id)->not->toBe($firstFee->id)
        ->and($profile->joiningFeeObligation->status)->toBe(JoiningFeeStatusEnum::UNPAID)
        ->and($profile->membershipEvents()->where('type', MembershipEvent::TYPE_REAPPLIED)->exists())->toBeTrue();

    Notification::assertSentTo($profile->user, MembershipStatusNotification::class,
        fn (MembershipStatusNotification $mail) => $mail->event === MembershipStatusNotification::REAPPLICATION_RECEIVED);

    // The number stays hidden from the member until they are approved again.
    $this->actingAs($profile->user->fresh())
        ->get(route('member.membership'))
        ->assertInertia(fn (Assert $page) => $page->where('membership.membershipNumber', null));

    $fee = $profile->joiningFeeObligation;
    app(JoiningFeeService::class)->submit($profile->load('joiningFeeObligation'), 'Z-2', now()->toDateString(), UploadedFile::fake()->create('proof.pdf', 10, 'application/pdf'));
    app(JoiningFeeService::class)->verify($fee->fresh(), $this->admin);

    expect(app(MembershipApprovalService::class)->approve($profile->fresh(), $this->admin))->toBeTrue();

    $profile->refresh();

    expect($profile->membership_number)->toBe(77)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::PROBATIONARY)
        ->and($profile->probation_start_date->toDateString())->toBe(now()->toDateString())
        ->and($profile->removed_at)->toBeNull()
        ->and($profile->reapplication_eligible_at)->toBeNull();
});

test('a rejected reapplication goes back to removed so they can try again', function () {
    $profile = removedMember();

    $this->actingAs($profile->user)->post(route('member.reapply.store'), reapplyPayload());
    app(MembershipApprovalService::class)->reject($profile->fresh(), $this->admin, 'Not yet');

    expect($profile->fresh()->membership_status)->toBe(MembershipStatusEnum::REMOVED);

    $this->actingAs($profile->user->fresh())->get(route('member.reapply'))->assertOk();
});

test('an existing member is added approved, eligible and fee exempt', function () {
    $payload = [
        'name' => 'Old Member',
        'email' => 'old@example.com',
        'existing_member' => true,
        'membership_number' => 12,
        'joined_at' => now()->subYears(2)->toDateString(),
        ...collect(reapplyPayload())->except(['name', 'accept_privacy', 'accept_terms'])->all(),
    ];

    $this->actingAs($this->admin)->post(route('admin.members.store'), $payload)->assertSessionHasNoErrors();

    $profile = User::where('email', 'old@example.com')->firstOrFail()->memberProfile;

    expect($profile->membership_number)->toBe(12)
        ->and($profile->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::ELIGIBLE)
        ->and($profile->probation_end_date)->toBeNull()
        ->and($profile->joiningFeeObligation->status)->toBe(JoiningFeeStatusEnum::EXEMPT)
        ->and(app(MembershipApprovalService::class)->nextMembershipNumber())->toBe(13)
        ->and(app(CampaignPublicationService::class)->cohortProfiles(now())->pluck('id'))->toContain($profile->id);

    Notification::assertSentTo($profile->user, MemberAccountCreatedNotification::class,
        fn (MemberAccountCreatedNotification $mail) => $mail->existingMember);

    $this->actingAs($this->admin)
        ->post(route('admin.members.store'), [...$payload, 'email' => 'other@example.com'])
        ->assertSessionHasErrors('membership_number');

    $this->actingAs($this->admin)
        ->post(route('admin.members.store'), [...$payload, 'email' => 'future@example.com', 'membership_number' => 14, 'joined_at' => now()->addDay()->toDateString()])
        ->assertSessionHasErrors('joined_at');
});

test('a member with no probation is eligible again once reinstated', function () {
    $profile = lifecycleMember('suspended', ['probation_start_date' => null, 'probation_end_date' => null]);
    $obligation = lifecycleObligation($profile, -20);

    $this->actingAs($this->admin)->post(route('admin.contributions.record-payment', $obligation), [
        'paidAt' => now()->subDays(25)->toDateString(),
        'reference' => 'Z-1',
    ]);

    expect($profile->fresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($profile->fresh()->eligibility_status)->toBe(EligibilityStatusEnum::ELIGIBLE);
});

test('an admin can terminate a member, who then cannot reapply', function () {
    $profile = lifecycleMember();

    $this->actingAs($profile->user)
        ->post(route('admin.members.terminate', $profile), ['reason' => 'x'])
        ->assertForbidden();

    $this->actingAs($this->admin)
        ->post(route('admin.members.terminate', $profile), ['reason' => ''])
        ->assertSessionHasErrors('reason');

    $this->actingAs($this->admin)
        ->post(route('admin.members.terminate', $profile), ['reason' => 'Fraud'])
        ->assertRedirect(route('admin.members.show', $profile));

    expect($profile->fresh()->membership_status)->toBe(MembershipStatusEnum::TERMINATED);
    Notification::assertSentTo($profile->user, MembershipStatusNotification::class);

    $this->actingAs($profile->user->fresh())->get(route('member.reapply'))->assertRedirect(route('login'));
    $this->assertGuest();
});

test('an eligible member with money past its deadline shows as not eligible', function () {
    $profile = lifecycleMember();
    $obligation = lifecycleObligation($profile, -2);

    $this->actingAs($profile->user)
        ->get(route('member.membership'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('membership.eligibility.isEligible', false)
            ->where('membership.eligibilityStatus', 'not_eligible'));

    $this->actingAs($this->admin)
        ->get(route('admin.members.index'))
        ->assertInertia(fn (Assert $page) => $page->where('items.0.status', 'not_eligible'));

    $this->actingAs($this->admin)
        ->get(route('admin.members.show', $profile))
        ->assertInertia(fn (Assert $page) => $page->where('member.status', 'not_eligible'));

    expect($profile->fresh()->eligibility_status)->toBe(EligibilityStatusEnum::ELIGIBLE);

    $obligation->update(['status' => CampaignObligationStatusEnum::Paid]);

    $this->actingAs($this->admin)
        ->get(route('admin.members.show', $profile))
        ->assertInertia(fn (Assert $page) => $page->where('member.status', 'eligible'));
});

test('an admin recorded payment is verified with a receipt and follows the late rule', function () {
    $profile = lifecycleMember();
    $obligation = lifecycleObligation($profile, -5);
    $data = ['paidAt' => now()->toDateString(), 'reference' => 'Z-9', 'note' => 'Seen in bank'];

    $this->actingAs($this->admin)
        ->post(route('admin.contributions.record-payment', $obligation), $data)
        ->assertRedirect(route('admin.contributions.show', $obligation));

    expect($obligation->fresh()->status)->toBe(CampaignObligationStatusEnum::Paid)
        ->and($obligation->fresh()->receipt)->not->toBeNull()
        ->and($profile->fresh()->eligibility_status)->toBe(EligibilityStatusEnum::PROBATIONARY);

    // A second click records nothing more.
    $this->actingAs($this->admin)->post(route('admin.contributions.record-payment', $obligation), $data);

    expect($obligation->submissions()->count())->toBe(1);

    $this->actingAs($profile->user->fresh())
        ->post(route('admin.contributions.record-payment', $obligation), $data)
        ->assertForbidden();
});
