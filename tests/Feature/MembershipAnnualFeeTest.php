<?php

use App\Enums\EligibilityStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\JoiningFeeObligation;
use App\Models\JoiningFeeSubmission;
use App\Models\MemberProfile;
use App\Models\MembershipFeeChange;
use App\Models\User;
use App\Notifications\AnnualFeeReminderNotification;
use App\Services\AnnualFeeService;
use App\Services\JoiningFeeService;
use App\Services\SettingsService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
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

    expect(runAnnualFees())->toBe(['issued' => 1, 'reminded' => 1, 'suspended' => 0])
        ->and(runAnnualFees())->toBe(['issued' => 0, 'reminded' => 0, 'suspended' => 0])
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
