<?php

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\FeeSettlementEnum;
use App\Enums\FundDistributionStatusEnum;
use App\Enums\RoleEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\Claim;
use App\Models\FundDistribution;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\FundDistributionService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

function distributionClaimMember(string $nok = 'Amina Recipient'): array
{
    $profile = MemberProfile::factory()->eligible()->create();
    $profile->user->assignRole(RoleEnum::USER->value);

    $claim = Claim::factory()->create([
        'member_profile_id' => $profile->id,
        'next_of_kin_name' => $nok,
    ]);

    $campaign = Campaign::factory()->published()->create([
        'claim_id' => $claim->id,
        'amount_per_member_cents' => 2000,
        'expected_contributors' => 2,
    ]);

    CampaignObligation::factory()->count(2)->create([
        'campaign_id' => $campaign->id,
        'amount_due_cents' => 2000,
        'status' => CampaignObligationStatusEnum::Paid,
    ]);

    return compact('profile', 'claim', 'campaign');
}

test('totals deduct one dollar per verified paid contribution', function () {
    ['campaign' => $campaign] = distributionClaimMember();

    $totals = app(FundDistributionService::class)->totalsForCampaign(
        $campaign,
        FeeSettlementEnum::DeductedFromFunds,
    );

    expect($totals['verifiedContributionsCount'])->toBe(2)
        ->and($totals['totalCollectedCents'])->toBe(4000)
        ->and($totals['administrativeFeeCents'])->toBe(200)
        ->and($totals['distributionAmountCents'])->toBe(3800);

    $separate = app(FundDistributionService::class)->totalsForCampaign(
        $campaign,
        FeeSettlementEnum::PaidSeparately,
    );

    expect($separate['distributionAmountCents'])->toBe(4000)
        ->and($separate['administrativeFeeCents'])->toBe(200);
});

test('admin can record a distribution from a campaign claim', function () {
    ['campaign' => $campaign, 'profile' => $profile] = distributionClaimMember('Patrick Kin');

    $this->actingAs($this->admin)
        ->post(route('admin.distributions.store'), [
            'campaignId' => $campaign->id,
            'recipientName' => 'Patrick Kin',
            'recipientRelationship' => 'Son',
            'feeSettlement' => FeeSettlementEnum::DeductedFromFunds->value,
            'paymentReference' => 'ZELLE-DIST-1',
            'distributionDate' => now()->toDateString(),
            'recipientVisible' => true,
        ])
        ->assertRedirect();

    $distribution = FundDistribution::query()->where('campaign_id', $campaign->id)->first();

    expect($distribution)->not->toBeNull()
        ->and($distribution->recipient_name)->toBe('Patrick Kin')
        ->and($distribution->recipient_member_profile_id)->toBe($profile->id)
        ->and($distribution->status)->toBe(FundDistributionStatusEnum::Distributed)
        ->and($distribution->administrative_fee_cents)->toBe(200)
        ->and($distribution->distribution_amount_cents)->toBe(3800);
});

test('a campaign can only have one distribution', function () {
    ['campaign' => $campaign] = distributionClaimMember();

    $this->actingAs($this->admin)
        ->post(route('admin.distributions.store'), [
            'campaignId' => $campaign->id,
            'recipientName' => 'First',
            'feeSettlement' => FeeSettlementEnum::DeductedFromFunds->value,
            'paymentReference' => 'REF-1',
            'distributionDate' => now()->toDateString(),
        ])
        ->assertRedirect();

    $this->actingAs($this->admin)
        ->from(route('admin.distributions.create'))
        ->post(route('admin.distributions.store'), [
            'campaignId' => $campaign->id,
            'recipientName' => 'Second',
            'feeSettlement' => FeeSettlementEnum::DeductedFromFunds->value,
            'paymentReference' => 'REF-2',
            'distributionDate' => now()->toDateString(),
        ])
        ->assertSessionHasErrors('campaignId');

    expect(FundDistribution::query()->where('campaign_id', $campaign->id)->count())->toBe(1);
});

test('admin can reconcile and toggle recipient visibility', function () {
    ['campaign' => $campaign] = distributionClaimMember();

    $distribution = app(FundDistributionService::class)->createFromCampaign(
        $campaign,
        $this->admin,
        [
            'recipientName' => 'Kin',
            'feeSettlement' => FeeSettlementEnum::DeductedFromFunds->value,
            'paymentReference' => 'REF',
            'distributionDate' => now()->toDateString(),
        ],
    );

    $this->actingAs($this->admin)
        ->post(route('admin.distributions.reconcile', $distribution))
        ->assertRedirect(route('admin.distributions.show', $distribution));

    expect($distribution->refresh()->status)->toBe(FundDistributionStatusEnum::Reconciled);

    $this->actingAs($this->admin)
        ->patch(route('admin.distributions.visibility', $distribution), [
            'recipientVisible' => false,
        ])
        ->assertRedirect();

    expect($distribution->refresh()->recipient_visible)->toBeFalse();
});

test('admin distributions index lists database records', function () {
    ['campaign' => $campaign] = distributionClaimMember();
    app(FundDistributionService::class)->createFromCampaign($campaign, $this->admin, [
        'recipientName' => 'Listed Kin',
        'feeSettlement' => FeeSettlementEnum::DeductedFromFunds->value,
        'paymentReference' => 'REF',
        'distributionDate' => now()->toDateString(),
    ]);

    $this->actingAs($this->admin)
        ->get(route('admin.distributions.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/distributions/index')
            ->has('items', 1)
            ->where('items.0.recipientName', 'Listed Kin'));
});
