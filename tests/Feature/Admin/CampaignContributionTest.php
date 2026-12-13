<?php

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\RoleEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\CampaignObligationSubmission;
use App\Models\JoiningFeeSubmission;
use App\Models\MemberProfile;
use App\Models\Receipt;
use App\Models\User;
use App\Services\CampaignContributionService;
use App\Services\JoiningFeeService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Storage::fake(CampaignObligationSubmission::DISK);
    Storage::fake(JoiningFeeSubmission::DISK);

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

function adminContributionMember(string $name = 'Contributor'): MemberProfile
{
    $user = User::factory()->create(['name' => $name]);
    $user->assignRole(RoleEnum::USER->value);

    return MemberProfile::factory()->probationary()->create(['user_id' => $user->id]);
}

function adminUnpaidObligation(MemberProfile $profile): CampaignObligation
{
    $campaign = Campaign::factory()->published()->create(['title' => 'Memorial for Test']);

    return CampaignObligation::factory()->create([
        'campaign_id' => $campaign->id,
        'member_profile_id' => $profile->id,
        'amount_due_cents' => $campaign->amount_per_member_cents,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);
}

function adminSubmitContribution(MemberProfile $profile, CampaignObligation $obligation, string $reference = 'ZELLE-ADMIN'): CampaignObligation
{
    return app(CampaignContributionService::class)->submit(
        $profile,
        $obligation,
        $reference,
        now()->subDay()->toDateString(),
        UploadedFile::fake()->create('proof.pdf', 100, 'application/pdf'),
    );
}

test('payment verification queue lists submitted obligations', function () {
    $profile = adminContributionMember('Pending Member');
    $obligation = adminUnpaidObligation($profile);
    adminSubmitContribution($profile, $obligation, 'ZELLE-QUEUE');

    $this->actingAs($this->admin)
        ->get(route('admin.payment-verification.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/payment-verification/index')
            ->has('items', 1)
            ->where('pendingCount', 1)
            ->where('items.0.memberName', 'Pending Member')
            ->where('items.0.paymentReference', 'ZELLE-QUEUE'));
});

test('an admin can verify a contribution and a receipt is created', function () {
    $profile = adminContributionMember();
    $obligation = adminUnpaidObligation($profile);
    adminSubmitContribution($profile, $obligation, 'ZELLE-VERIFY');

    $this->actingAs($this->admin)
        ->post(route('admin.payment-verification.verify', $obligation))
        ->assertRedirect(route('admin.payment-verification.show', $obligation));

    $obligation->refresh();

    expect($obligation->status)->toBe(CampaignObligationStatusEnum::Paid)
        ->and(Receipt::query()->where('campaign_obligation_id', $obligation->id)->exists())->toBeTrue();

    $receipt = Receipt::query()->where('campaign_obligation_id', $obligation->id)->first();

    expect($receipt->receipt_number)->toStartWith('R-')
        ->and($receipt->zelle_reference)->toBe('ZELLE-VERIFY')
        ->and($receipt->amount_cents)->toBe($obligation->amount_due_cents);
});

test('an admin can reject a contribution and the member may resubmit', function () {
    $profile = adminContributionMember();
    $obligation = adminUnpaidObligation($profile);
    adminSubmitContribution($profile, $obligation, 'ZELLE-FIRST');

    $this->actingAs($this->admin)
        ->post(route('admin.payment-verification.reject', $obligation), [
            'reason' => 'Please upload a clearer receipt.',
        ])
        ->assertRedirect(route('admin.payment-verification.show', $obligation));

    expect($obligation->refresh()->status)->toBe(CampaignObligationStatusEnum::Rejected)
        ->and($obligation->rejection_reason)->toBe('Please upload a clearer receipt.');

    $this->actingAs($profile->user)
        ->post(route('member.contributions.submit', $obligation), [
            'paidAt' => now()->toDateString(),
            'reference' => 'ZELLE-SECOND',
            'proof' => UploadedFile::fake()->create('proof2.pdf', 100, 'application/pdf'),
        ])
        ->assertRedirect();

    expect($obligation->refresh()->status)->toBe(CampaignObligationStatusEnum::Submitted)
        ->and($obligation->rejection_reason)->toBeNull()
        ->and($obligation->latestActiveSubmission()?->reference)->toBe('ZELLE-SECOND');
});

test('an admin can download contribution proof', function () {
    $profile = adminContributionMember();
    $obligation = adminUnpaidObligation($profile);
    adminSubmitContribution($profile, $obligation);
    $submission = $obligation->latestActiveSubmission();

    $this->actingAs($this->admin)
        ->get(route('admin.payment-verification.proof', [$obligation, $submission]))
        ->assertOk();
});

test('campaign contributions page lists obligations for a campaign', function () {
    $profile = adminContributionMember('Campaign Member');
    $obligation = adminUnpaidObligation($profile);

    $this->actingAs($this->admin)
        ->get(route('admin.campaigns.contributions', $obligation->campaign))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/campaigns/contributions')
            ->where('campaign.id', (string) $obligation->campaign_id)
            ->has('contributions', 1)
            ->where('contributions.0.member.fullName', 'Campaign Member'));
});

test('verifying a joining fee also creates a receipt', function () {
    $profile = adminContributionMember('Joining Fee Member');
    unpaidJoiningFee($profile);

    app(JoiningFeeService::class)->submit(
        $profile,
        'ZELLE-JF',
        now()->subDay()->toDateString(),
        UploadedFile::fake()->create('proof.pdf', 100, 'application/pdf'),
    );

    $obligation = $profile->joiningFeeObligation;

    $this->actingAs($this->admin)
        ->post(route('admin.joining-fees.verify', $obligation))
        ->assertRedirect();

    expect($obligation->refresh()->status)->toBe(JoiningFeeStatusEnum::VERIFIED)
        ->and(Receipt::query()->where('joining_fee_obligation_id', $obligation->id)->exists())->toBeTrue();
});

test('member can view their own receipt after verify', function () {
    $profile = adminContributionMember();
    $obligation = adminUnpaidObligation($profile);
    adminSubmitContribution($profile, $obligation);
    app(CampaignContributionService::class)->verify($obligation, $this->admin);

    $receipt = Receipt::query()->where('campaign_obligation_id', $obligation->id)->firstOrFail();

    $this->actingAs($profile->user)
        ->get(route('member.receipts.show', $receipt))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/receipts/show')
            ->where('receipt.receiptNumber', $receipt->receipt_number)
            ->where('receipt.amountCents', $receipt->amount_cents));
});
