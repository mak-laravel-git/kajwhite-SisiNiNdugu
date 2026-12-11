<?php

use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\AdminActivity;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\MembershipApprovalService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    $this->service = app(MembershipApprovalService::class);
    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

test('approval assigns sequential numbers and starts a 90 day probation', function () {
    $first = MemberProfile::factory()->create();
    $second = MemberProfile::factory()->create();
    $firstPaidAt = now()->subDays(12)->toDateString();
    $secondPaidAt = now()->subDays(7)->toDateString();
    verifiedJoiningFee($first, $firstPaidAt);
    verifiedJoiningFee($second, $secondPaidAt);

    expect($this->service->nextMembershipNumber())->toBe(1)
        ->and($this->service->approve($first, $this->admin, 'ok'))->toBeTrue()
        ->and($this->service->approve($second, $this->admin))->toBeTrue();

    $first->refresh();

    expect($first->membership_number)->toBe(1)
        ->and($second->refresh()->membership_number)->toBe(2)
        ->and($first->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($first->eligibility_status)->toBe(EligibilityStatusEnum::PROBATIONARY)
        ->and($first->probation_start_date->toDateString())->toBe($firstPaidAt)
        ->and($first->probation_end_date->isSameDay($first->probation_start_date->copy()->addDays(90)))->toBeTrue()
        ->and($first->admin_notes)->toBe('ok')
        ->and($this->service->nextMembershipNumber())->toBe(3)
        ->and(AdminActivity::count())->toBe(2);
});

test('a reviewed application cannot be approved or rejected again', function () {
    $profile = MemberProfile::factory()->create();
    verifiedJoiningFee($profile);

    expect($this->service->approve($profile, $this->admin))->toBeTrue()
        ->and($this->service->approve($profile, $this->admin))->toBeFalse()
        ->and($this->service->reject($profile, $this->admin))->toBeFalse()
        ->and($profile->refresh()->membership_number)->toBe(1);
});

test('approval without a verified joining fee throws a validation exception', function () {
    $profile = MemberProfile::factory()->create();
    unpaidJoiningFee($profile);

    expect(fn () => $this->service->approve($profile, $this->admin))
        ->toThrow(ValidationException::class);

    expect($profile->refresh()->membership_status)->toBe(MembershipStatusEnum::PENDING_APPROVAL)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::NONE)
        ->and($profile->membership_number)->toBeNull();
});

test('rejection stores the reason, falls back to a default and never numbers', function () {
    $withReason = MemberProfile::factory()->create();
    $withoutReason = MemberProfile::factory()->create();

    expect($this->service->reject($withReason, $this->admin, 'Outside DMV'))->toBeTrue()
        ->and($this->service->reject($withoutReason, $this->admin))->toBeTrue();

    expect($withReason->refresh()->membership_status)->toBe(MembershipStatusEnum::REJECTED)
        ->and($withReason->eligibility_status)->toBe(EligibilityStatusEnum::NONE)
        ->and($withReason->rejection_reason)->toBe('Outside DMV')
        ->and($withReason->membership_number)->toBeNull()
        ->and($withoutReason->refresh()->membership_status)->toBe(MembershipStatusEnum::REJECTED)
        ->and($withoutReason->eligibility_status)->toBe(EligibilityStatusEnum::NONE)
        ->and($withoutReason->rejection_reason)->toContain('eligibility');
});

test('requesting information keeps the application pending', function () {
    $profile = MemberProfile::factory()->create();

    $this->service->requestInfo($profile, $this->admin, 'Proof of address');

    expect($profile->refresh()->admin_notes)->toBe('Info requested: Proof of address')
        ->and($profile->membership_status)->toBe(MembershipStatusEnum::PENDING_APPROVAL)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::NONE)
        ->and(AdminActivity::where('action', 'Requested more information')->count())->toBe(1);
});
