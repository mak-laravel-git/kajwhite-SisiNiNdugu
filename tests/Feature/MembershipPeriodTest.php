<?php

use App\Enums\JoiningFeeStatusEnum;
use App\Enums\RoleEnum;
use App\Models\JoiningFeeObligation;
use App\Models\MemberProfile;
use App\Models\MembershipPeriod;
use App\Models\User;
use App\Services\AnnualFeeService;
use App\Services\CampaignPublicationService;
use App\Services\MembershipApprovalService;
use App\Services\MembershipEligibilityService;
use App\Services\MembershipPeriodService;
use App\Services\MembershipReapplicationService;
use App\Services\MembershipRestoreService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Notification::fake();

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

/** A pending applicant whose fee was paid on the given day and verified. */
function paidApplicant(string $paidAt): MemberProfile
{
    $profile = MemberProfile::factory()->create(['applied_at' => '2026-12-01']);
    $profile->user->assignRole(RoleEnum::USER->value);
    verifiedFee($profile, $paidAt);

    return $profile;
}

function verifiedFee(MemberProfile $profile, string $paidAt): void
{
    $fee = JoiningFeeObligation::factory()->create([
        'member_profile_id' => $profile->id,
        'status' => JoiningFeeStatusEnum::VERIFIED,
    ]);
    $fee->submissions()->create([
        'amount_cents' => $fee->amount_cents,
        'paid_at' => $paidAt,
        'reference' => 'ZL',
        'proof_path' => '',
        'original_name' => '',
        'status' => 'submitted',
        'submitted_at' => now(),
    ]);
}

test('approval records registration, fee payment and official joining dates', function () {
    $this->travelTo('2026-12-10 10:00');
    $profile = paidApplicant('2026-12-03');

    app(MembershipApprovalService::class)->approve($profile, $this->admin);

    $period = MembershipPeriod::sole();

    expect($period->registered_at->toDateString())->toBe('2026-12-01')
        ->and($period->fee_paid_at->toDateString())->toBe('2026-12-03')
        ->and($period->joined_at->toDateString())->toBe('2026-12-10')
        ->and($period->ended_at)->toBeNull();

    $this->actingAs($this->admin)->get(route('admin.members.show', $profile))
        ->assertInertia(fn (Assert $page) => $page->where('membershipHistory.0.joinedAt', '2026-12-10')
            ->where('membershipHistory.0.feePaidAt', '2026-12-03'));
    $this->actingAs($profile->user->fresh())->get(route('member.membership'))
        ->assertInertia(fn (Assert $page) => $page->has('membership.membershipHistory', 1));
});

test('coming back after removal adds a record and keeps the old one', function () {
    $this->travelTo('2026-01-10 10:00');
    $profile = paidApplicant('2026-01-05');
    app(MembershipApprovalService::class)->approve($profile, $this->admin);

    $this->travelTo('2026-06-01 10:00');
    app(MembershipEligibilityService::class)->remove($profile->fresh(), $this->admin, 'Left');

    $this->travelTo('2026-12-01 10:00');
    // The reapplication itself, as MembershipReapplicationService leaves it.
    app(MembershipReapplicationService::class)->reapply($profile->fresh(), [
        'name' => 'Back Again', 'phone' => '+12025550100', 'country' => 'US', 'state' => 'MD', 'city' => 'Bethesda',
    ]);
    verifiedFee($profile, '2026-12-01');
    app(MembershipApprovalService::class)->approve($profile->fresh(), $this->admin);

    $periods = MembershipPeriod::orderBy('id')->get();

    expect($periods)->toHaveCount(2)
        ->and($periods[0]->joined_at->toDateString())->toBe('2026-01-10')
        ->and($periods[0]->ended_at->toDateString())->toBe('2026-06-01')
        ->and($periods[0]->end_reason)->toBe('Left')
        ->and($periods[1]->joined_at->toDateString())->toBe('2026-12-01')
        ->and($periods[1]->ended_at)->toBeNull()
        ->and($periods[1]->membership_number)->toBe($periods[0]->membership_number);
});

test('a member whose joining date is not reached yet is not in a campaign', function () {
    $joined = MemberProfile::factory()->eligible()->create(['membership_number' => 1]);
    $noDate = MemberProfile::factory()->eligible()->create(['membership_number' => 2, 'approved_at' => null]);
    MemberProfile::factory()->eligible()->create(['membership_number' => 3, 'approved_at' => now()->addWeek()]);

    expect(app(CampaignPublicationService::class)->cohortProfiles()->pluck('id')->all())->toBe([$joined->id, $noDate->id]);
});

test('members who had already joined are given a record by the migration', function () {
    $active = MemberProfile::factory()->eligible()->create(['membership_number' => 1]);
    verifiedFee($active, '2026-02-02');
    $removed = MemberProfile::factory()->eligible()->create(['membership_number' => 2]);
    $removed->update(['membership_status' => 'removed', 'removed_at' => '2026-03-03', 'removal_reason' => 'Left']);
    MemberProfile::factory()->create();

    $migration = require database_path('migrations/2026_12_17_093840_backfill_membership_periods.php');
    $migration->up();
    $migration->up();

    $history = app(MembershipPeriodService::class);

    expect(MembershipPeriod::count())->toBe(2)
        ->and($history->history($active)[0]['feePaidAt'])->toBe('2026-02-02')
        ->and($history->history($removed)[0]['endedAt'])->toBe('2026-03-03');
});

test('restoring a removed member starts a new record with a new joining date', function () {
    $this->travelTo('2026-01-10 10:00');
    $profile = paidApplicant('2026-01-05');
    app(MembershipApprovalService::class)->approve($profile, $this->admin);
    $profile->refresh()->update([
        'membership_status' => 'terminated',
        'removed_at' => now(),
        'removal_reason' => AnnualFeeService::REASON_UNPAID_REMOVAL,
    ]);
    app(MembershipPeriodService::class)->close($profile, AnnualFeeService::REASON_UNPAID_REMOVAL);

    $this->travelTo('2026-07-01 10:00');
    app(MembershipRestoreService::class)->restore($profile->fresh(), $this->admin, 'ZL-R', '2026-07-01');

    $latest = MembershipPeriod::latest('id')->first();

    expect(MembershipPeriod::count())->toBe(2)
        ->and($latest->source)->toBe(MembershipPeriod::SOURCE_RESTORED)
        ->and($latest->joined_at->toDateString())->toBe('2026-07-01')
        ->and($profile->fresh()->approved_at->toDateString())->toBe('2026-07-01');
});
