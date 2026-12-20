<?php

use App\Actions\Fortify\CreateNewUser;
use App\Enums\EligibilityStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\JoiningFeeObligation;
use App\Models\NextOfKin;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function applicationPayload(array $overrides = []): array
{
    $defaults = [
        'name' => 'Mariam Juma',
        'email' => 'mariam@example.com',
        'password' => 'Secret-pass-123',
        'password_confirmation' => 'Secret-pass-123',
        'phone' => '+1 202-555-3000',
        'country' => 'USA',
        'state' => 'Maryland',
        'city' => 'Silver Spring',
        'next_of_kin' => [
            'name' => 'Hassan Juma',
            'relationship' => 'Spouse',
            'phone' => '+1 202-555-3001',
        ],
        'spouse' => 'Hassan Juma',
        'father' => 'Juma Sr.',
        'mother' => '',
        'children' => ['Lisa Juma', '  '],
        'brothers' => ['David Juma'],
        'sisters' => [],
        'accept_privacy' => true,
        'accept_terms' => true,
    ];

    $overrides['next_of_kin'] = [...$defaults['next_of_kin'], ...($overrides['next_of_kin'] ?? [])];

    return [...$defaults, ...$overrides];
}

test('an applicant registers with the full membership application and lands on the member dashboard', function () {
    $this->post(route('register.store'), applicationPayload())
        ->assertRedirect(route('member.dashboard', absolute: false));

    $this->assertAuthenticated();

    $user = User::where('email', 'mariam@example.com')->firstOrFail();
    $profile = $user->memberProfile;

    expect($user->hasRole('user'))->toBeTrue()
        ->and($profile->membership_status)->toBe(MembershipStatusEnum::PENDING_APPROVAL)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::NONE)
        ->and($profile->membership_number)->toBeNull()
        ->and($profile->city)->toBe('Silver Spring')
        ->and($profile->nextOfKin->name)->toBe('Hassan Juma')
        ->and($profile->familyMembers->map(fn ($m) => $m->relationship->value.':'.$m->name)->sort()->values()->all())
        ->toBe(['brother:David Juma', 'child:Lisa Juma', 'father:Juma Sr.', 'spouse:Hassan Juma'])
        ->and($profile->joiningFeeObligation)->not->toBeNull()
        ->and($profile->joiningFeeObligation->amount_cents)->toBe(JoiningFeeObligation::AMOUNT_CENTS)
        ->and($profile->joiningFeeObligation->status)->toBe(JoiningFeeStatusEnum::UNPAID);
});

test('an applicant can open the member dashboard without verifying their email but not the admin portal', function () {
    $this->post(route('register.store'), applicationPayload());

    $this->get(route('member.dashboard'))->assertOk();
    $this->get(route('admin.dashboard'))->assertForbidden();
});

test('family members are optional', function () {
    $this->post(route('register.store'), applicationPayload([
        'spouse' => '', 'father' => '', 'mother' => '',
        'children' => [], 'brothers' => [], 'sisters' => [],
    ]))->assertRedirect(route('member.dashboard', absolute: false));

    expect(User::firstWhere('email', 'mariam@example.com')->memberProfile->familyMembers)->toHaveCount(0);
});

test('registration rejects incomplete applications', function (array $overrides, string|array $errorKey) {
    $this->post(route('register.store'), applicationPayload($overrides))
        ->assertSessionHasErrors($errorKey);

    $this->assertGuest();
    expect(User::count())->toBe(0);
})->with([
    'missing phone' => [['phone' => ''], 'phone'],
    'missing state' => [['state' => ''], 'state'],
    'state outside the DMV' => [['state' => 'California'], 'state'],
    'country other than USA' => [['country' => 'Canada'], 'country'],
    'missing next of kin name' => [['next_of_kin' => ['name' => '']], 'next_of_kin.name'],
    'invalid kin relationship' => [['next_of_kin' => ['relationship' => 'Cousin']], 'next_of_kin.relationship'],
    'privacy not accepted' => [['accept_privacy' => false], 'accept_privacy'],
    'terms not accepted' => [['accept_terms' => false], 'accept_terms'],
    'password mismatch' => [['password_confirmation' => 'different'], 'password'],
]);

test('registration rejects a duplicate email with a helpful message', function () {
    User::factory()->create(['email' => 'mariam@example.com']);

    $this->post(route('register.store'), applicationPayload())
        ->assertSessionHasErrors(['email' => CreateNewUser::DUPLICATE_EMAIL_MESSAGE]);

    expect(User::where('email', 'mariam@example.com')->count())->toBe(1);
});

test('registration rejects a duplicate email typed in different letter case', function () {
    User::factory()->create(['email' => 'mariam@example.com']);

    $this->post(route('register.store'), applicationPayload(['email' => 'MARIAM@example.com']))
        ->assertSessionHasErrors(['email' => CreateNewUser::DUPLICATE_EMAIL_MESSAGE]);
});

it('rejects a phone number in the wrong format and stores a valid one tidily', function () {
    $this->post(route('register.store'), applicationPayload(['phone' => 'abc123']))
        ->assertSessionHasErrors(['phone' => 'Enter a valid phone number, for example +1 202-555-1234.']);

    $this->post(route('register.store'), applicationPayload(['phone' => '(202) 555-3000']));

    expect(User::where('email', 'mariam@example.com')->first()->memberProfile->phone)->toBe('+1 202-555-3000');
});

it('checks the next of kin contact number like the member phone and stores it tidily', function () {
    $this->post(route('register.store'), applicationPayload(['next_of_kin' => ['phone' => 'abc123']]))
        ->assertSessionHasErrors(['next_of_kin.phone' => 'Enter a valid phone number, for example +1 202-555-1234.']);

    $this->post(route('register.store'), applicationPayload(['next_of_kin' => ['phone' => '(240) 555-3001']]));

    expect(NextOfKin::query()->sole()->phone)->toBe('+1 240-555-3001');
});
