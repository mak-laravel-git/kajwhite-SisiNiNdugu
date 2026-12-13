<?php

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\RoleEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\CampaignObligationSubmission;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\CampaignContributionService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Storage::fake(CampaignObligationSubmission::DISK);
});

function contributionMember(): MemberProfile
{
    $profile = MemberProfile::factory()->probationary()->create();
    $profile->user->assignRole(RoleEnum::USER->value);

    return $profile;
}

function contributionAdmin(): User
{
    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    return $admin;
}

function unpaidObligation(MemberProfile $profile, ?Campaign $campaign = null): CampaignObligation
{
    $campaign ??= Campaign::factory()->published()->create();

    return CampaignObligation::factory()->create([
        'campaign_id' => $campaign->id,
        'member_profile_id' => $profile->id,
        'amount_due_cents' => $campaign->amount_per_member_cents,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);
}

function submitContribution(MemberProfile $profile, CampaignObligation $obligation, string $reference = 'ZELLE-CT-001'): CampaignObligation
{
    return app(CampaignContributionService::class)->submit(
        $profile,
        $obligation,
        $reference,
        now()->subDay()->toDateString(),
        UploadedFile::fake()->create('proof.pdf', 100, 'application/pdf'),
    );
}

test('a member can list their campaign obligations', function () {
    $profile = contributionMember();
    $obligation = unpaidObligation($profile);

    $this->actingAs($profile->user)
        ->get(route('member.contributions'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/contributions')
            ->has('contributions', 1)
            ->where('contributions.0.id', (string) $obligation->id)
            ->where('contributions.0.status', CampaignObligationStatusEnum::Unpaid->value));
});

test('a member can submit campaign contribution proof', function () {
    $profile = contributionMember();
    $obligation = unpaidObligation($profile);

    $this->actingAs($profile->user)
        ->post(route('member.contributions.submit', $obligation), [
            'paidAt' => now()->subDay()->toDateString(),
            'reference' => 'ZELLE-CT-123',
            'proof' => UploadedFile::fake()->create('proof.pdf', 100, 'application/pdf'),
        ])
        ->assertRedirect();

    $obligation->refresh();
    $submission = $obligation->latestActiveSubmission();

    expect($obligation->status)->toBe(CampaignObligationStatusEnum::Submitted)
        ->and($submission)->not->toBeNull()
        ->and($submission->reference)->toBe('ZELLE-CT-123')
        ->and($submission->original_name)->toBe('proof.pdf');

    Storage::disk(CampaignObligationSubmission::DISK)->assertExists($submission->proof_path);
});

test('contribution submit requires proof and reference', function () {
    $profile = contributionMember();
    $obligation = unpaidObligation($profile);

    $this->actingAs($profile->user)
        ->post(route('member.contributions.submit', $obligation), [
            'paidAt' => now()->toDateString(),
        ])
        ->assertSessionHasErrors(['reference', 'proof']);
});

test('a member cannot submit another members obligation', function () {
    $owner = contributionMember();
    $other = contributionMember();
    $obligation = unpaidObligation($owner);

    $this->actingAs($other->user)
        ->post(route('member.contributions.submit', $obligation), [
            'paidAt' => now()->subDay()->toDateString(),
            'reference' => 'ZELLE-HACK',
            'proof' => UploadedFile::fake()->create('proof.pdf', 100, 'application/pdf'),
        ])
        ->assertForbidden();
});

test('a member cannot submit when already paid', function () {
    $profile = contributionMember();
    $obligation = unpaidObligation($profile);
    submitContribution($profile, $obligation);

    app(CampaignContributionService::class)->verify($obligation, contributionAdmin());

    $this->actingAs($profile->user)
        ->post(route('member.contributions.submit', $obligation->fresh()), [
            'paidAt' => now()->toDateString(),
            'reference' => 'ZELLE-AGAIN',
            'proof' => UploadedFile::fake()->create('proof.pdf', 100, 'application/pdf'),
        ])
        ->assertSessionHasErrors('contribution');
});

test('outstanding and payment history pages use database obligations', function () {
    $profile = contributionMember();
    $unpaid = unpaidObligation($profile);
    $submitted = unpaidObligation($profile);
    submitContribution($profile, $submitted, 'ZELLE-HIST');

    $this->actingAs($profile->user)
        ->get(route('member.outstanding'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/outstanding')
            ->has('contributions', 2));

    $this->actingAs($profile->user)
        ->get(route('member.payment-history'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/payment-history')
            ->has('contributions', 1)
            ->where('contributions.0.id', (string) $submitted->id));

    expect($unpaid->fresh()->status)->toBe(CampaignObligationStatusEnum::Unpaid);
});
