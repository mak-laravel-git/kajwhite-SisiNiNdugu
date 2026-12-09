<?php

use App\Enums\MemberStatusEnum;
use App\Enums\RoleEnum;
use App\Models\AdminActivity;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\MembershipApprovalService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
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

    expect($this->service->nextMembershipNumber())->toBe(1)
        ->and($this->service->approve($first, $this->admin, 'ok'))->toBeTrue()
        ->and($this->service->approve($second, $this->admin))->toBeTrue();

    $first->refresh();

    expect($first->membership_number)->toBe(1)
        ->and($second->refresh()->membership_number)->toBe(2)
        ->and($first->status)->toBe(MemberStatusEnum::PROBATIONARY)
        ->and($first->probation_end_date->isSameDay($first->approved_at->copy()->addDays(90)))->toBeTrue()
        ->and($first->admin_notes)->toBe('ok')
        ->and($this->service->nextMembershipNumber())->toBe(3)
        ->and(AdminActivity::count())->toBe(2);
});

test('a reviewed application cannot be approved or rejected again', function () {
    $profile = MemberProfile::factory()->create();

    expect($this->service->approve($profile, $this->admin))->toBeTrue()
        ->and($this->service->approve($profile, $this->admin))->toBeFalse()
        ->and($this->service->reject($profile, $this->admin))->toBeFalse()
        ->and($profile->refresh()->membership_number)->toBe(1);
});

test('rejection stores the reason, falls back to a default and never numbers', function () {
    $withReason = MemberProfile::factory()->create();
    $withoutReason = MemberProfile::factory()->create();

    expect($this->service->reject($withReason, $this->admin, 'Outside DMV'))->toBeTrue()
        ->and($this->service->reject($withoutReason, $this->admin))->toBeTrue();

    expect($withReason->refresh()->rejection_reason)->toBe('Outside DMV')
        ->and($withReason->membership_number)->toBeNull()
        ->and($withoutReason->refresh()->rejection_reason)->toContain('eligibility');
});

test('requesting information keeps the application pending', function () {
    $profile = MemberProfile::factory()->create();

    $this->service->requestInfo($profile, $this->admin, 'Proof of address');

    expect($profile->refresh()->admin_notes)->toBe('Info requested: Proof of address')
        ->and($profile->status)->toBe(MemberStatusEnum::PENDING_APPROVAL)
        ->and(AdminActivity::where('action', 'Requested more information')->count())->toBe(1);
});
