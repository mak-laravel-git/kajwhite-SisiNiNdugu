<?php

use App\Enums\JoiningFeeStatusEnum;
use App\Models\JoiningFeeObligation;
use App\Models\JoiningFeeSubmission;
use App\Models\MemberProfile;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| The closure you provide to your test functions is always bound to a specific PHPUnit test
| case class. By default, that class is "PHPUnit\Framework\TestCase". Of course, you may
| need to change it using the "pest()" function to bind different classes or traits.
|
*/

pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->in('Feature');

/*
|--------------------------------------------------------------------------
| Expectations
|--------------------------------------------------------------------------
|
| When you're writing tests, you often need to check that values meet certain conditions. The
| "expect()" function gives you access to a set of "expectations" methods that you can use
| to assert different things. Of course, you may extend the Expectation API at any time.
|
*/

expect()->extend('toBeOne', function () {
    return $this->toBe(1);
});

/*
|--------------------------------------------------------------------------
| Functions
|--------------------------------------------------------------------------
|
| While Pest is very powerful out-of-the-box, you may have some testing code specific to your
| project that you don't want to repeat in every file. Here you can also expose helpers as
| global functions to help you to reduce the number of lines of code in your test files.
|
*/

/**
 * Attach a verified joining fee with a known payment date for approval tests.
 */
function verifiedJoiningFee(MemberProfile $profile, ?string $paidAt = null): JoiningFeeObligation
{
    $paidAt ??= now()->subDays(3)->toDateString();

    $obligation = JoiningFeeObligation::factory()->verified()->create([
        'member_profile_id' => $profile->id,
    ]);

    JoiningFeeSubmission::factory()->create([
        'joining_fee_obligation_id' => $obligation->id,
        'paid_at' => $paidAt,
        'status' => JoiningFeeSubmission::STATUS_SUBMITTED,
    ]);

    return $obligation;
}

/**
 * Attach an unpaid joining fee obligation (registration default).
 */
function unpaidJoiningFee(MemberProfile $profile): JoiningFeeObligation
{
    return JoiningFeeObligation::factory()->create([
        'member_profile_id' => $profile->id,
        'status' => JoiningFeeStatusEnum::UNPAID,
    ]);
}
