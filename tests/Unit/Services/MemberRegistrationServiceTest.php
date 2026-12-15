<?php

use App\Enums\EligibilityStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\JoiningFeeObligation;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\MemberAccountCreatedNotification;
use App\Services\JoiningFeeService;
use App\Services\MemberRegistrationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function registrationData(array $overrides = []): array
{
    return [
        'name' => 'Mariam Juma', 'email' => 'mariam@example.com', 'password' => 'Secret-pass-123',
        'phone' => '+1 202-555-3000', 'country' => 'USA', 'state' => 'Maryland', 'city' => 'Silver Spring',
        'next_of_kin' => ['name' => 'Hassan', 'relationship' => 'Spouse', 'phone' => '+1 202-555-3001'],
        'spouse' => 'Hassan', 'father' => '', 'mother' => null,
        'children' => ['Lisa', '  '], 'brothers' => ['David'], 'sisters' => [],
        ...$overrides,
    ];
}

test('registering creates the account, role, profile, kin and non blank family rows', function () {
    $user = app(MemberRegistrationService::class)->register(registrationData());

    $profile = $user->memberProfile;

    expect($user->hasRole('user'))->toBeTrue()
        ->and($profile->membership_status)->toBe(MembershipStatusEnum::PENDING_APPROVAL)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::NONE)
        ->and($profile->membership_number)->toBeNull()
        ->and($profile->nextOfKin->name)->toBe('Hassan')
        ->and($profile->familyMembers->pluck('name')->sort()->values()->all())->toBe(['David', 'Hassan', 'Lisa'])
        ->and($profile->joiningFeeObligation)->not->toBeNull()
        ->and($profile->joiningFeeObligation->amount_cents)->toBe(JoiningFeeObligation::AMOUNT_CENTS)
        ->and($profile->joiningFeeObligation->status)->toBe(JoiningFeeStatusEnum::UNPAID);
});

test('a failure while saving the registration rolls the whole registration back', function () {
    $this->mock(JoiningFeeService::class)->shouldReceive('createUnpaid')->andThrow(new Exception('boom'));

    expect(fn () => app(MemberRegistrationService::class)->register(registrationData()))
        ->toThrow(Exception::class);

    expect(User::count())->toBe(0)
        ->and(MemberProfile::count())->toBe(0)
        ->and(JoiningFeeObligation::count())->toBe(0);
});

test('createByAdmin creates a pending applicant and sends an activation notification', function () {
    Notification::fake();

    $payload = registrationData();
    unset($payload['password']);

    $user = app(MemberRegistrationService::class)->createByAdmin($payload);
    $profile = $user->memberProfile;

    expect($user->hasRole('user'))->toBeTrue()
        ->and($profile->membership_status)->toBe(MembershipStatusEnum::PENDING_APPROVAL)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::NONE)
        ->and($profile->membership_number)->toBeNull()
        ->and($profile->nextOfKin->name)->toBe('Hassan')
        ->and($profile->joiningFeeObligation)->not->toBeNull()
        ->and($profile->joiningFeeObligation->amount_cents)->toBe(JoiningFeeObligation::AMOUNT_CENTS)
        ->and($profile->joiningFeeObligation->status)->toBe(JoiningFeeStatusEnum::UNPAID);

    Notification::assertSentTo($user, MemberAccountCreatedNotification::class);
});
