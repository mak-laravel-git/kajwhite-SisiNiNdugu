<?php

use App\Enums\EligibilityStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\CampaignObligation;
use App\Models\JoiningFeeObligation;
use App\Models\JoiningFeeSubmission;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use App\Models\MembershipFeeChange;
use App\Models\User;
use App\Notifications\AnnualFeeReminderNotification;
use App\Services\AnnualFeeService;
use App\Services\CampaignContributionService;
use App\Services\JoiningFeeService;
use App\Services\MembershipReapplicationService;
use App\Services\SettingsService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Storage::fake(JoiningFeeSubmission::DISK);
    Notification::fake();
    $this->travelTo('2027-01-05 09:00:00');

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

function annualFeeMember(string $state = 'eligible'): MemberProfile
{
    $profile = MemberProfile::factory()->{$state}()->create();
    $profile->user->assignRole(RoleEnum::USER->value);

    return $profile;
}

function runAnnualFees(bool $dryRun = false): array
{
    return app(AnnualFeeService::class)->run($dryRun);
}

test('an admin changes the annual fee and the change is kept in history', function () {
    $this->actingAs($this->admin)
        ->put(route('admin.settings.membership.update'), [
            'amount' => '12.50',
            'note' => 'Board decision',
            'current_password' => 'password',
        ])
        ->assertSessionHasNoErrors();

    $change = MembershipFeeChange::query()->latest('id')->first();

    expect(app(SettingsService::class)->membershipFeeCents())->toBe(1250)
        ->and($change->old_amount_cents)->toBe(1000)
        ->and($change->new_amount_cents)->toBe(1250)
        ->and($change->changed_by)->toBe($this->admin->id)
        ->and($change->note)->toBe('Board decision');

    $this->actingAs($this->admin)
        ->get(route('admin.settings.membership'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('rules.annualFee', 12.5)
            ->where('feeHistory.0.newAmountCents', 1250)
            ->where('feeHistory.0.changedBy', $this->admin->name));
});

test('saving the same amount adds no history', function () {
    $before = MembershipFeeChange::query()->count();

    $this->actingAs($this->admin)->put(route('admin.settings.membership.update'), [
        'amount' => '10',
        'current_password' => 'password',
    ]);

    expect(MembershipFeeChange::query()->count())->toBe($before);
});

test('changing the fee needs a valid amount, the password and an admin', function () {
    $this->actingAs($this->admin)
        ->put(route('admin.settings.membership.update'), ['amount' => '0', 'current_password' => 'wrong'])
        ->assertSessionHasErrors(['amount', 'current_password']);

    $this->actingAs(annualFeeMember()->user)
        ->put(route('admin.settings.membership.update'), ['amount' => '1', 'current_password' => 'password'])
        ->assertForbidden();

    expect(app(SettingsService::class)->membershipFeeCents())->toBe(1000);
});

test('a new amount applies only to fees issued afterwards', function () {
    $first = annualFeeMember();
    runAnnualFees();

    app(SettingsService::class)->updateMembershipFee(1500, $this->admin, null);
    $second = annualFeeMember();
    runAnnualFees();

    expect($first->joiningFeeObligation()->first()->amount_cents)->toBe(1000)
        ->and($second->joiningFeeObligation()->first()->amount_cents)->toBe(1500);
});

test('existing members are billed once for January 31 and reminded once per stage', function () {
    $member = annualFeeMember();

    expect(runAnnualFees())->toBe(['issued' => 1, 'reminded' => 1, 'suspended' => 0, 'removed' => 0])
        ->and(runAnnualFees())->toBe(['issued' => 0, 'reminded' => 0, 'suspended' => 0, 'removed' => 0])
        ->and($member->joiningFeeObligation()->first()->due_date->toDateString())->toBe('2027-01-31');

    $this->travelTo('2027-01-25 09:00:00');
    expect(runAnnualFees()['reminded'])->toBe(1);

    $this->travelTo('2027-01-30 09:00:00');
    expect(runAnnualFees()['reminded'])->toBe(1)
        ->and(runAnnualFees()['reminded'])->toBe(0);

    Notification::assertSentToTimes($member->user, AnnualFeeReminderNotification::class, 3);
});

test('a dry run changes nothing', function () {
    annualFeeMember();

    expect(runAnnualFees(dryRun: true)['issued'])->toBe(1)
        ->and(JoiningFeeObligation::query()->count())->toBe(0);
});

test('an unpaid member is suspended after the due date but not one awaiting verification', function () {
    $unpaid = annualFeeMember();
    $waiting = annualFeeMember();
    runAnnualFees();
    $waiting->joiningFeeObligation()->first()->update(['status' => JoiningFeeStatusEnum::SUBMITTED]);

    $this->travelTo('2027-01-31 23:00:00');
    expect(runAnnualFees()['suspended'])->toBe(0);

    $this->travelTo('2027-02-01 09:00:00');
    $this->artisan('membership:annual-fees')->assertSuccessful();

    expect($unpaid->refresh()->membership_status)->toBe(MembershipStatusEnum::SUSPENDED)
        ->and($unpaid->suspension_reason)->toBe(AnnualFeeService::REASON_OVERDUE_FEE)
        ->and($unpaid->effectiveEligibility())->toBe(EligibilityStatusEnum::NOT_ELIGIBLE)
        ->and($waiting->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED);
});

test('recording an overdue payment reinstates the member and sets the next cycle', function () {
    $member = annualFeeMember();
    runAnnualFees();
    $this->travelTo('2027-02-03 09:00:00');
    runAnnualFees();
    $fee = $member->joiningFeeObligation()->first();

    $this->actingAs($this->admin)
        ->post(route('admin.joining-fees.record-payment', $fee), [
            'paidAt' => '2027-02-02',
            'reference' => 'ZELLE-LATE',
        ])
        ->assertSessionHasNoErrors();

    $fee->refresh();

    expect($fee->status)->toBe(JoiningFeeStatusEnum::VERIFIED)
        ->and($fee->covers_until->toDateString())->toBe('2028-01-31')
        ->and($member->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($member->suspended_at)->toBeNull()
        ->and($member->receipts()->latest('id')->first()->label)->toBe('Annual Membership Fee 2027');

    $this->travelTo('2028-01-02 09:00:00');
    expect(runAnnualFees()['issued'])->toBe(1)
        ->and($member->joiningFeeObligation()->first()->due_date->toDateString())->toBe('2028-01-31');
});

test('a new member renews by the end of the month before their anniversary', function () {
    $this->travelTo('2027-07-15 09:00:00');
    $member = annualFeeMember('probationary');
    $fee = app(JoiningFeeService::class)->createUnpaid($member);

    app(JoiningFeeService::class)->recordByAdmin($fee, $this->admin, 'ZELLE-NEW', '2027-07-15');

    expect($fee->refresh()->covers_until->toDateString())->toBe('2028-06-30');

    $this->travelTo('2028-05-30 09:00:00');
    expect(runAnnualFees()['issued'])->toBe(0);

    $this->travelTo('2028-05-31 09:00:00');
    expect(runAnnualFees()['issued'])->toBe(1)
        ->and($member->joiningFeeObligation()->first()->due_date->toDateString())->toBe('2028-06-30');
});

test('the member sees the current fee with its history and a dashboard notice', function () {
    $member = annualFeeMember();
    runAnnualFees();

    $this->actingAs($member->user)
        ->get(route('member.joining-fee'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('joiningFee.label', 'Annual Membership Fee 2027')
            ->where('joiningFee.dueDate', '2027-01-31')
            ->has('joiningFee.history', 1)
            ->where('snnPolicy.annualFee', 10));

    $this->actingAs($member->user)
        ->get(route('member.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('annualFeeDue.amountCents', 1000)
            ->where('annualFeeDue.overdue', false));
});

test('the rollout moves unpaid fees to the new amount and records the change', function () {
    MembershipFeeChange::query()->delete();
    $unpaid = JoiningFeeObligation::factory()->create(['amount_cents' => 2000, 'type' => JoiningFeeObligation::TYPE_JOINING]);
    $paid = JoiningFeeObligation::factory()->verified()->create(['amount_cents' => 2000, 'type' => JoiningFeeObligation::TYPE_JOINING]);

    (require database_path('migrations/2026_12_17_035405_switch_to_annual_membership_fee.php'))->up();

    expect($unpaid->refresh()->amount_cents)->toBe(1000)
        ->and($unpaid->type)->toBe(JoiningFeeObligation::TYPE_ANNUAL)
        ->and($paid->refresh()->amount_cents)->toBe(2000)
        ->and(MembershipFeeChange::query()->sole()->old_amount_cents)->toBe(2000);
});

/** An approved member whose 2027 fee was issued and left unpaid. */
function unpaidFor2027(): MemberProfile
{
    $member = annualFeeMember();
    runAnnualFees();

    return $member;
}

function restoreMember(MemberProfile $member, User $admin, string $paidAt): TestResponse
{
    return test()->actingAs($admin)->post(route('admin.members.restore', $member), [
        'paidAt' => $paidAt,
        'reference' => 'ZELLE-BACK',
    ]);
}

test('a fee paid after its due date restarts probation and one paid in time does not', function () {
    $onTime = unpaidFor2027();
    $late = annualFeeMember();
    runAnnualFees();
    $probation = $onTime->probation_start_date->toDateString();

    app(JoiningFeeService::class)->recordByAdmin($onTime->joiningFeeObligation()->first(), $this->admin, 'A', '2027-01-05');

    $this->travelTo('2027-02-03 09:00:00');
    runAnnualFees();
    app(JoiningFeeService::class)->recordByAdmin($late->joiningFeeObligation()->first(), $this->admin, 'B', '2027-02-02');

    $late->refresh();

    expect($onTime->refresh()->probation_start_date->toDateString())->toBe($probation)
        ->and($late->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($late->eligibility_status)->toBe(EligibilityStatusEnum::PROBATIONARY)
        ->and($late->probation_start_date->toDateString())->toBe('2027-02-02')
        ->and($late->probation_end_date->toDateString())->toBe(
            $late->probation_start_date->copy()->addDays(MemberProfile::probationDays())->toDateString()
        )
        ->and(MembershipEvent::query()->where('member_profile_id', $late->id)
            ->where('type', MembershipEvent::TYPE_PROBATION_RESTARTED)->sole()->probation_start_date->toDateString())->toBe('2027-02-02');
});

test('a suspended member is not reactivated while anything else is outstanding', function () {
    $member = unpaidFor2027();
    $campaignDue = CampaignObligation::factory()->create(['member_profile_id' => $member->id]);
    $this->travelTo('2027-02-03 09:00:00');
    runAnnualFees();

    app(JoiningFeeService::class)->recordByAdmin($member->joiningFeeObligation()->first(), $this->admin, 'A', '2027-02-02');

    expect($member->refresh()->membership_status)->toBe(MembershipStatusEnum::SUSPENDED);

    app(CampaignContributionService::class)->recordByAdmin($campaignDue, $this->admin, 'C', '2027-02-03', null, null);

    expect($member->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED);
});

test('an unpaid member is warned and then removed 30 days after the due date', function () {
    $unpaid = unpaidFor2027();
    $waiting = annualFeeMember();
    runAnnualFees();
    $waiting->joiningFeeObligation()->first()->update(['status' => JoiningFeeStatusEnum::SUBMITTED]);

    $this->travelTo('2027-02-23 09:00:00');
    expect(runAnnualFees()['reminded'])->toBe(1)
        ->and(runAnnualFees()['reminded'])->toBe(0);

    $this->travelTo('2027-03-01 09:00:00');
    expect(runAnnualFees()['removed'])->toBe(0);

    $this->travelTo('2027-03-02 09:00:00');
    expect(runAnnualFees(dryRun: true)['removed'])->toBe(1)
        ->and(runAnnualFees()['removed'])->toBe(1)
        ->and($unpaid->refresh()->membership_status)->toBe(MembershipStatusEnum::TERMINATED)
        ->and($unpaid->removed_at->toDateString())->toBe('2027-03-02')
        ->and($unpaid->removal_reason)->toBe(AnnualFeeService::REASON_UNPAID_REMOVAL)
        ->and($unpaid->membership_number)->not->toBeNull()
        ->and($waiting->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED);
});

test('a permanently removed member is signed out of the account', function () {
    $member = unpaidFor2027();
    $this->travelTo('2027-03-02 09:00:00');
    runAnnualFees();

    $this->actingAs($member->user->fresh())
        ->get(route('member.dashboard'))
        ->assertRedirect(route('login'))
        ->assertSessionHasErrors('email');

    $this->assertGuest();
});

test('restoring in a later year collects the old fee and that year only', function () {
    $member = unpaidFor2027();
    $number = $member->membership_number;
    $this->travelTo('2027-03-02 09:00:00');
    runAnnualFees();
    $this->travelTo('2029-05-10 09:00:00');

    $this->actingAs($this->admin)
        ->get(route('admin.members.show', $member))
        ->assertInertia(fn (Assert $page) => $page->where('restore.totalCents', 2000)->has('restore.fees', 2));

    restoreMember($member, $this->admin, '2029-05-09')->assertSessionHasNoErrors();

    $member->refresh();

    expect($member->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($member->eligibility_status)->toBe(EligibilityStatusEnum::PROBATIONARY)
        ->and($member->membership_number)->toBe($number)
        ->and($member->removed_at)->toBeNull()
        ->and($member->probation_start_date->toDateString())->toBe('2029-05-09')
        ->and($member->feeObligations()->where('status', JoiningFeeStatusEnum::VERIFIED)->count())->toBe(2)
        ->and($member->joiningFeeObligation()->first()->due_date->toDateString())->toBe('2029-01-31')
        ->and($member->joiningFeeObligation()->first()->covers_until->toDateString())->toBe('2030-01-31');
});

test('restoring in the same year collects the old fee once', function () {
    $member = unpaidFor2027();
    $this->travelTo('2027-03-02 09:00:00');
    runAnnualFees();
    $this->travelTo('2027-04-01 09:00:00');

    restoreMember($member, $this->admin, '2027-04-01')->assertSessionHasNoErrors();

    expect($member->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($member->feeObligations()->count())->toBe(1);
});

test('restoring waits for campaign dues and is only for fee removals', function () {
    $member = unpaidFor2027();
    CampaignObligation::factory()->create(['member_profile_id' => $member->id]);
    $this->travelTo('2027-03-02 09:00:00');
    runAnnualFees();

    restoreMember($member, $this->admin, '2027-03-02')->assertSessionHasErrors('restore');

    $terminated = annualFeeMember();
    $terminated->update(['membership_status' => MembershipStatusEnum::TERMINATED]);

    restoreMember($terminated, $this->admin, '2027-03-02')->assertSessionHasErrors('restore');

    expect($member->refresh()->membership_status)->toBe(MembershipStatusEnum::TERMINATED);
});

test('a reapplying member is not charged twice for a paid year', function () {
    $paid = annualFeeMember('removed');
    $paid->update(['reapplication_eligible_at' => now()->subDay()]);
    JoiningFeeObligation::factory()->verified()->create(['member_profile_id' => $paid->id, 'covers_until' => '2027-12-31']);

    app(MembershipReapplicationService::class)->reapply($paid, [
        'name' => 'Back Again', 'phone' => '+1 202-555-0100', 'country' => 'USA', 'state' => 'Maryland', 'city' => 'Bowie',
    ]);

    expect($paid->feeObligations()->count())->toBe(1)
        ->and($paid->refresh()->membership_status)->toBe(MembershipStatusEnum::PENDING_APPROVAL);
});

test('a fee past its date is flagged overdue everywhere it is listed', function () {
    $member = unpaidFor2027();
    $this->travelTo('2027-02-03 09:00:00');

    $this->actingAs($this->admin)
        ->get(route('admin.joining-fees.index', ['status' => 'overdue']))
        ->assertInertia(fn (Assert $page) => $page->has('items', 1)->where('items.0.isOverdue', true));

    $this->actingAs($member->user)
        ->get(route('member.joining-fee'))
        ->assertInertia(fn (Assert $page) => $page->where('joiningFee.isOverdue', true));
});
