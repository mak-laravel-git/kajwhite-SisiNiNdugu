<?php

use App\Enums\JoiningFeeStatusEnum;
use App\Enums\RoleEnum;
use App\Models\JoiningFeeSubmission;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\JoiningFeeService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Storage::fake(JoiningFeeSubmission::DISK);
});

function joiningFeeMember(): MemberProfile
{
    $profile = MemberProfile::factory()->create();
    $profile->user->assignRole(RoleEnum::USER->value);
    unpaidJoiningFee($profile);

    return $profile;
}

function joiningFeeAdmin(): User
{
    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    return $admin;
}

function submitJoiningFee(MemberProfile $profile, string $reference = 'ZELLE-123456'): void
{
    app(JoiningFeeService::class)->submit(
        $profile,
        $reference,
        now()->subDay()->toDateString(),
        UploadedFile::fake()->create('proof.pdf', 100, 'application/pdf'),
    );
}

test('a member can view the joining fee page', function () {
    $profile = joiningFeeMember();

    $this->actingAs($profile->user)
        ->get(route('member.joining-fee'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/joining-fee')
            ->where('joiningFee.amountCents', 2000)
            ->where('joiningFee.status', JoiningFeeStatusEnum::UNPAID->value)
            ->where('joiningFee.canSubmit', true));
});

test('a member can submit joining fee proof', function () {
    $profile = joiningFeeMember();

    $this->actingAs($profile->user)
        ->post(route('member.joining-fee.submit'), [
            'paidAt' => now()->subDay()->toDateString(),
            'reference' => 'ZELLE-123456',
            'proof' => UploadedFile::fake()->create('proof.pdf', 100, 'application/pdf'),
        ])
        ->assertRedirect();

    $obligation = $profile->joiningFeeObligation->refresh();
    $submission = $obligation->latestActiveSubmission();

    expect($obligation->status)->toBe(JoiningFeeStatusEnum::SUBMITTED)
        ->and($submission)->not->toBeNull()
        ->and($submission->reference)->toBe('ZELLE-123456')
        ->and($submission->original_name)->toBe('proof.pdf');

    Storage::disk(JoiningFeeSubmission::DISK)->assertExists($submission->proof_path);
});

test('a guest is redirected from the joining fee page', function () {
    $this->get(route('member.joining-fee'))
        ->assertRedirect(route('login'));
});

test('an admin can verify and reject joining fees from application routes', function () {
    $verifiedProfile = joiningFeeMember();
    $rejectedProfile = joiningFeeMember();
    submitJoiningFee($verifiedProfile, 'ZELLE-VERIFY');
    submitJoiningFee($rejectedProfile, 'ZELLE-REJECT');

    $this->actingAs(joiningFeeAdmin())
        ->post(route('admin.applications.verify-fee', $verifiedProfile))
        ->assertRedirect();

    $this->post(route('admin.applications.reject-fee', $rejectedProfile), [
        'reason' => 'The payment reference could not be confirmed.',
    ])->assertRedirect();

    expect($verifiedProfile->joiningFeeObligation->refresh()->status)->toBe(JoiningFeeStatusEnum::VERIFIED)
        ->and($rejectedProfile->joiningFeeObligation->refresh()->status)->toBe(JoiningFeeStatusEnum::REJECTED)
        ->and($rejectedProfile->joiningFeeObligation->rejection_reason)
        ->toBe('The payment reference could not be confirmed.');
});

test('a member can resubmit joining fee proof after rejection', function () {
    $profile = joiningFeeMember();
    submitJoiningFee($profile, 'ZELLE-FIRST');

    $this->actingAs(joiningFeeAdmin())
        ->post(route('admin.applications.reject-fee', $profile), [
            'reason' => 'Please upload a clearer receipt.',
        ])
        ->assertRedirect();

    $this->actingAs($profile->user)
        ->post(route('member.joining-fee.submit'), [
            'paidAt' => now()->toDateString(),
            'reference' => 'ZELLE-SECOND',
            'proof' => UploadedFile::fake()->create('proof.pdf', 100, 'application/pdf'),
        ])
        ->assertRedirect();

    $obligation = $profile->joiningFeeObligation->refresh();

    expect($obligation->status)->toBe(JoiningFeeStatusEnum::SUBMITTED)
        ->and($obligation->rejection_reason)->toBeNull()
        ->and($obligation->submissions)->toHaveCount(2)
        ->and($obligation->submissions()->where('status', JoiningFeeSubmission::STATUS_SUPERSEDED)->count())->toBe(1)
        ->and($obligation->latestActiveSubmission()?->reference)->toBe('ZELLE-SECOND');
});
