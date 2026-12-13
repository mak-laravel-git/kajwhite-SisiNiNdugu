<?php

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('review eligibility dry-run lists auto-eligible members without changing data', function () {
    $due = MemberProfile::factory()->probationary()->create([
        'probation_start_date' => now()->subDays(100),
        'probation_end_date' => now()->subDay(),
        'membership_number' => 7,
    ]);
    MemberProfile::factory()->probationary()->create([
        'probation_end_date' => now()->addDays(30),
    ]);

    $this->artisan('members:review-eligibility', ['--dry-run' => true])
        ->assertSuccessful()
        ->expectsOutputToContain('auto-eligible');

    expect($due->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($due->eligibility_status)->toBe(EligibilityStatusEnum::PROBATIONARY)
        ->and(MembershipEvent::count())->toBe(0);
});

test('review eligibility marks members eligible when contributions are complete', function () {
    $due = MemberProfile::factory()->probationary()->create([
        'probation_start_date' => now()->subDays(100),
        'probation_end_date' => now()->subDay(),
        'membership_number' => 7,
    ]);

    $this->artisan('members:review-eligibility')
        ->assertSuccessful()
        ->expectsOutputToContain('Marked 1 member(s) eligible');

    expect($due->refresh()->eligibility_status)->toBe(EligibilityStatusEnum::ELIGIBLE)
        ->and(MembershipEvent::count())->toBe(1);
});

test('review eligibility skips members with incomplete contributions', function () {
    $due = MemberProfile::factory()->probationary()->create([
        'probation_start_date' => now()->subDays(100),
        'probation_end_date' => now()->subDay(),
        'membership_number' => 8,
    ]);

    CampaignObligation::factory()->create([
        'member_profile_id' => $due->id,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);

    $this->artisan('members:review-eligibility')
        ->assertSuccessful()
        ->expectsOutputToContain('contributions incomplete')
        ->expectsOutputToContain('No members were marked eligible');

    expect($due->refresh()->eligibility_status)->toBe(EligibilityStatusEnum::PROBATIONARY)
        ->and(MembershipEvent::count())->toBe(0);
});
