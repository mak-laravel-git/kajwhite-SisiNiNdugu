<?php

use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\User;
use App\Services\ClaimSubmissionService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Support\Facades\Hash;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
});

test('user seeder makes the demo member eligible to file bereavement claims', function () {
    $this->seed(UserSeeder::class);

    $user = User::query()->where('email', 'user@dev.com')->firstOrFail();
    $profile = $user->memberProfile;

    expect($user->hasRole(RoleEnum::USER->value))->toBeTrue()
        ->and($profile)->not->toBeNull()
        ->and($profile->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::ELIGIBLE)
        ->and($profile->membership_number)->not->toBeNull()
        ->and($profile->nextOfKin)->not->toBeNull()
        ->and(app(ClaimSubmissionService::class)->blockedReason($profile))->toBeNull();

    // Re-seed updates an older pending profile into claim-ready state.
    $profile->update([
        'membership_status' => MembershipStatusEnum::PENDING_APPROVAL,
        'eligibility_status' => EligibilityStatusEnum::NONE,
        'membership_number' => null,
    ]);

    $this->seed(UserSeeder::class);
    $profile->refresh();

    expect($profile->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::ELIGIBLE)
        ->and(Hash::check('user@dev.com', $user->fresh()->password))->toBeTrue();
});
