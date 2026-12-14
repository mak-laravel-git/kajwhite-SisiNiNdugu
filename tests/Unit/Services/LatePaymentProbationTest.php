<?php

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\CampaignObligationSubmission;
use App\Models\JoiningFeeSubmission;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use App\Models\User;
use App\Services\CampaignContributionService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Storage::fake(CampaignObligationSubmission::DISK);
    Storage::fake(JoiningFeeSubmission::DISK);

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
    $this->service = app(CampaignContributionService::class);
});

test('verifying a late payment restarts probation and clears suspension', function () {
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::USER->value);

    $profile = MemberProfile::factory()->suspended()->create([
        'user_id' => $user->id,
        'probation_start_date' => now()->subDays(200),
        'probation_end_date' => now()->subDays(110),
    ]);

    $campaign = Campaign::factory()->published()->create([
        'due_at' => now()->subDays(10),
    ]);

    $obligation = CampaignObligation::factory()->create([
        'campaign_id' => $campaign->id,
        'member_profile_id' => $profile->id,
        'amount_due_cents' => $campaign->amount_per_member_cents,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);

    $this->service->submit(
        $profile,
        $obligation,
        'ZELLE-LATE',
        now()->subDay()->toDateString(),
        UploadedFile::fake()->create('proof.pdf', 100, 'application/pdf'),
    );

    expect($this->service->verify($obligation->fresh(), $this->admin))->toBeTrue();

    $profile->refresh();

    expect($profile->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::PROBATIONARY)
        ->and($profile->suspended_at)->toBeNull()
        ->and($profile->suspension_reason)->toBeNull()
        ->and($profile->probation_start_date)->not->toBeNull()
        ->and($profile->probation_end_date?->equalTo(
            $profile->probation_start_date->copy()->addDays(MemberProfile::probationDays())
        ))->toBeTrue()
        ->and($profile->probation_start_date->toDateString())->toBe(now()->subDay()->toDateString())
        ->and(MembershipEvent::query()->where('type', MembershipEvent::TYPE_PROBATION_RESTARTED)->count())->toBe(1)
        ->and($obligation->fresh()->status)->toBe(CampaignObligationStatusEnum::Paid);
});

test('verifying an on-time payment does not restart probation', function () {
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::USER->value);

    $profile = MemberProfile::factory()->eligible()->create([
        'user_id' => $user->id,
        'probation_start_date' => now()->subDays(120),
        'probation_end_date' => now()->subDays(30),
    ]);

    $originalStart = $profile->probation_start_date->copy();
    $originalEnd = $profile->probation_end_date->copy();

    $campaign = Campaign::factory()->published()->create([
        'due_at' => now()->addDays(3),
    ]);

    $obligation = CampaignObligation::factory()->create([
        'campaign_id' => $campaign->id,
        'member_profile_id' => $profile->id,
        'amount_due_cents' => $campaign->amount_per_member_cents,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);

    $this->service->submit(
        $profile,
        $obligation,
        'ZELLE-ONTIME',
        now()->toDateString(),
        UploadedFile::fake()->create('proof.pdf', 100, 'application/pdf'),
    );

    expect($this->service->verify($obligation->fresh(), $this->admin))->toBeTrue();

    $profile->refresh();

    expect($profile->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::ELIGIBLE)
        ->and($profile->probation_start_date?->equalTo($originalStart))->toBeTrue()
        ->and($profile->probation_end_date?->equalTo($originalEnd))->toBeTrue()
        ->and(MembershipEvent::query()->where('type', MembershipEvent::TYPE_PROBATION_RESTARTED)->count())->toBe(0);
});

function paidObligationFor(MemberProfile $profile, int $dueInDays): CampaignObligation
{
    return CampaignObligation::factory()->create([
        'campaign_id' => Campaign::factory()->published()->create(['due_at' => now()->addDays($dueInDays)->endOfDay()->startOfSecond()])->id,
        'member_profile_id' => $profile->id,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);
}

function submitPaidOn(MemberProfile $profile, CampaignObligation $obligation, int $daysAgo): void
{
    app(CampaignContributionService::class)->submit(
        $profile,
        $obligation,
        'ZELLE-DATE',
        now()->subDays($daysAgo)->toDateString(),
        UploadedFile::fake()->create('proof.pdf', 100, 'application/pdf'),
    );
}

test('a payment made in time is not late even when it is verified after the deadline', function () {
    $profile = MemberProfile::factory()->eligible()->create();
    $obligation = paidObligationFor($profile, -5);
    submitPaidOn($profile, $obligation, 5);

    $this->service->verify($obligation->fresh(), $this->admin);

    expect($profile->fresh()->eligibility_status)->toBe(EligibilityStatusEnum::ELIGIBLE)
        ->and(MembershipEvent::count())->toBe(0);
});

test('an on-time payment reinstates a suspended member without a new probation', function () {
    $profile = MemberProfile::factory()->suspended()->create();
    $start = $profile->probation_start_date->toDateString();
    $obligation = paidObligationFor($profile, -9);
    submitPaidOn($profile, $obligation, 10);

    $this->service->verify($obligation->fresh(), $this->admin);

    $profile->refresh();

    expect($profile->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($profile->suspended_at)->toBeNull()
        ->and($profile->probation_start_date->toDateString())->toBe($start)
        ->and(MembershipEvent::query()->where('type', MembershipEvent::TYPE_REINSTATED)->count())->toBe(1);
});

test('a member stays suspended while another contribution is past the grace period', function () {
    $profile = MemberProfile::factory()->suspended()->create();
    paidObligationFor($profile, -20);
    $obligation = paidObligationFor($profile, -9);
    submitPaidOn($profile, $obligation, 10);

    $this->service->verify($obligation->fresh(), $this->admin);

    expect($profile->fresh()->membership_status)->toBe(MembershipStatusEnum::SUSPENDED);
});
