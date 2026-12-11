<?php

use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('review eligibility dry-run and normal run change no data while contributions are untracked', function () {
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
        ->expectsOutputToContain('manual confirmation required');

    expect($due->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($due->eligibility_status)->toBe(EligibilityStatusEnum::PROBATIONARY)
        ->and(MembershipEvent::count())->toBe(0);

    $this->artisan('members:review-eligibility')
        ->assertSuccessful()
        ->expectsOutputToContain('No members were marked eligible');

    expect($due->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($due->eligibility_status)->toBe(EligibilityStatusEnum::PROBATIONARY)
        ->and(MembershipEvent::count())->toBe(0);
});
