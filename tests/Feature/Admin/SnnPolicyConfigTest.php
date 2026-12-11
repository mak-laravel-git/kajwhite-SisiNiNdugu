<?php

use App\Enums\RoleEnum;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\MembershipApprovalService;
use App\Services\MembershipEligibilityService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Carbon;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
});

test('probation end date uses configured probation days', function () {
    config(['snn.probation_days' => 30]);

    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    $profile = MemberProfile::factory()->create();
    $paidAt = now()->subDays(5)->toDateString();
    verifiedJoiningFee($profile, $paidAt);

    expect(app(MembershipApprovalService::class)->approve($profile, $admin))->toBeTrue();

    $profile->refresh();

    expect($profile->probation_end_date->toDateString())
        ->toBe(Carbon::parse($paidAt)->addDays(30)->toDateString());
});

test('removal reapplication wait uses configured days', function () {
    config(['snn.reapplication_wait_days' => 14]);

    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);
    $profile = MemberProfile::factory()->probationary()->create();

    expect(app(MembershipEligibilityService::class)->remove($profile, $admin, 'Test removal'))->toBeTrue();

    $profile->refresh();

    expect($profile->reapplication_eligible_at->toDateString())
        ->toBe(now()->addDays(14)->toDateString());
});
