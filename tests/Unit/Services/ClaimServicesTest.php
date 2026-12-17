<?php

use App\Enums\ClaimStatusEnum;
use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\Claim;
use App\Models\ClaimDocument;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\ClaimDirectoryService;
use App\Services\ClaimReviewService;
use App\Services\ClaimSubmissionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

function claimData(array $overrides = []): array
{
    return array_merge([
        'deceasedName' => 'Amina Juma',
        'relationship' => 'mother',
        'dateOfDeath' => now()->subDay()->toDateString(),
        'description' => 'Short illness.',
        'nextOfKinName' => 'Neema',
        'nextOfKinContact' => '+255700',
    ], $overrides);
}

test('only eligible members are allowed to file, with a reason otherwise', function (?string $state, ?string $needle) {
    $profile = $state === null ? null : MemberProfile::factory()->{$state}()->create();
    $reason = (new ClaimSubmissionService)->blockedReason($profile);

    $needle === null ? expect($reason)->toBeNull() : expect($reason)->toContain($needle);
})->with([
    'no profile' => [null, 'registration'],
    'eligible' => ['eligible', null],
    'probationary' => ['probationary', 'probationary'],
    'suspended' => ['suspended', 'outstanding contribution'],
    'removed' => ['removed', 'eligible members'],
]);

test('a member submission is gated server-side and stores files privately', function () {
    Storage::fake(ClaimDocument::DISK);
    $service = new ClaimSubmissionService;
    $eligible = MemberProfile::factory()->eligible()->create();
    $probationary = MemberProfile::factory()->probationary()->create();

    expect(fn () => $service->submitForMember($probationary, $probationary->user, claimData(), []))
        ->toThrow(ValidationException::class);

    $claim = $service->submitForMember($eligible, $eligible->user, claimData(), ['death_certificate' => UploadedFile::fake()->create('a.pdf', 10, 'application/pdf')]);

    expect($claim->documents)->toHaveCount(1);
    Storage::disk(ClaimDocument::DISK)->assertExists($claim->documents->first()->path);
});

test('a failed creation leaves no orphan files or rows', function () {
    Storage::fake(ClaimDocument::DISK);
    $service = new ClaimSubmissionService;
    $profile = MemberProfile::factory()->eligible()->create();
    $service->submitForMember($profile, $profile->user, claimData(), []);

    expect(fn () => $service->submitForMember($profile, $profile->user, claimData(), [UploadedFile::fake()->create('a.pdf', 10, 'application/pdf')]))
        ->toThrow(ValidationException::class);

    expect(Claim::count())->toBe(1)->and(Storage::disk(ClaimDocument::DISK)->allFiles())->toBe([]);
});

test('status transitions follow the workflow', function () {
    expect(ClaimStatusEnum::SUBMITTED->canTransitionTo(ClaimStatusEnum::APPROVED))->toBeTrue()
        ->and(ClaimStatusEnum::ADDITIONAL_INFO_REQUIRED->canTransitionTo(ClaimStatusEnum::UNDER_REVIEW))->toBeTrue()
        ->and(ClaimStatusEnum::REJECTED->canTransitionTo(ClaimStatusEnum::APPROVED))->toBeFalse()
        ->and(ClaimStatusEnum::APPROVED->canTransitionTo(ClaimStatusEnum::REJECTED))->toBeFalse()
        ->and(ClaimStatusEnum::APPROVED->canTransitionTo(ClaimStatusEnum::CAMPAIGN_CREATED))->toBeTrue();
});

test('the review service decides a claim exactly once', function () {
    $admin = User::factory()->create();
    $claim = Claim::factory()->create();
    $service = new ClaimReviewService;

    expect($service->approve($claim, $admin))->toBeTrue()
        ->and($service->approve($claim, $admin))->toBeFalse()
        ->and($service->reject($claim, $admin, 'late'))->toBeFalse()
        ->and($claim->refresh()->status)->toBe(ClaimStatusEnum::APPROVED)
        ->and($claim->events)->toHaveCount(1);
});

test('the directory flags relationship and eligibility mismatches', function () {
    $claim = Claim::factory()->create(['deceased_name' => 'Unknown Person']);
    $claim->memberProfile->update([
        'membership_status' => MembershipStatusEnum::SUSPENDED,
        'eligibility_status' => EligibilityStatusEnum::NOT_ELIGIBLE,
    ]);

    expect((new ClaimDirectoryService)->reviewFlags($claim->refresh()->load('memberProfile.user')))
        ->toBe(['familyRecordMatch' => false, 'memberEligible' => false, 'nextOfKinMatch' => false, 'familyChanges' => []]);
});

test('a self claim matches the member\'s own name', function () {
    $profile = MemberProfile::factory()->eligible()->create();
    $claim = Claim::factory()->create([
        'member_profile_id' => $profile->id,
        'relationship' => 'self',
        'deceased_name' => strtoupper($profile->user->name),
    ]);

    expect((new ClaimDirectoryService)->reviewFlags($claim->load('memberProfile.user'))['familyRecordMatch'])->toBeTrue();
});
