<?php

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\FeeSettlementEnum;
use App\Enums\FundDistributionStatusEnum;
use App\Enums\RoleEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\Claim;
use App\Models\ClaimPaymentDetail;
use App\Models\FundDistribution;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\CampaignPublicationService;
use App\Services\ClaimPaymentDetailService;
use App\Services\FundDistributionService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Storage::fake(ClaimPaymentDetail::DISK);

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

/**
 * @return list<string> what the user's bell holds
 */
function gapBell(User $user): array
{
    return $user->notifications()->get()->pluck('data.title')->sort()->values()->all();
}

function gapMember(): MemberProfile
{
    $profile = MemberProfile::factory()->eligible()->create();
    $profile->user->assignRole(RoleEnum::USER->value);

    return $profile;
}

/**
 * @return array{0: Claim, 1: ClaimPaymentDetail, 2: MemberProfile}
 */
function gapClaimWithDetails(bool $verified = false): array
{
    $profile = gapMember();
    $claim = Claim::factory()->create(['member_profile_id' => $profile->id]);
    $factory = ClaimPaymentDetail::factory();
    $detail = ($verified ? $factory->verified() : $factory)->create(['claim_id' => $claim->id]);

    return [$claim, $detail, $profile];
}

/**
 * @return array{distribution: FundDistribution, profile: MemberProfile}
 */
function gapDistribution(array $state = []): array
{
    $profile = gapMember();
    $claim = Claim::factory()->create(['member_profile_id' => $profile->id]);
    $campaign = Campaign::factory()->published()->create(['claim_id' => $claim->id]);

    $distribution = FundDistribution::factory()->create([
        'campaign_id' => $campaign->id,
        'claim_id' => $claim->id,
        'recipient_member_profile_id' => $profile->id,
        ...$state,
    ]);

    return compact('distribution', 'profile');
}

test('verifying the zelle details tells the claimant, and a stale verify tells nobody', function () {
    [$claim, $detail, $profile] = gapClaimWithDetails();
    $service = app(ClaimPaymentDetailService::class);

    expect($service->verify($claim, $this->admin, 'stale-fingerprint'))->toBeFalse()
        ->and(gapBell($profile->user))->toBe([]);

    expect($service->verify($claim, $this->admin, $detail->fingerprint()))->toBeTrue();

    $data = $profile->user->notifications()->sole()->data;

    expect($data['title'])->toBe('Your family Zelle details were verified')
        ->and($data['category'])->toBe('claims')
        ->and($data['url'])->toBe(route('member.claims.show', $claim, false))
        ->and(json_encode($data))->not->toContain($detail->zelle_contact);
});

test('a member editing the zelle details alerts the admins, an admin edit does not', function () {
    [$claim, , $profile] = gapClaimWithDetails();
    $service = app(ClaimPaymentDetailService::class);
    $payload = [
        'zelleHolderName' => 'Neema Juma',
        'zelleContact' => 'neema.family@example.com',
        'zelleBankName' => 'Chase',
        'zelleRelationship' => 'Sister',
    ];

    $service->updateByAdmin($claim, $this->admin, $payload, null);

    expect(gapBell($this->admin))->toBe([]);

    expect($service->updateByMember($claim, $payload, null))->toBeTrue();

    $data = $this->admin->notifications()->sole()->data;

    expect($data['title'])->toBe('Zelle details to verify')
        ->and($data['message'])->toContain($profile->user->name)
        ->and($data['url'])->toBe(route('admin.claims.show', $claim, false))
        ->and(gapBell($profile->user))->toBe([]);
});

test('a member who may no longer edit the details sends no alert', function () {
    [$claim, , $profile] = gapClaimWithDetails(verified: true);

    $saved = app(ClaimPaymentDetailService::class)->updateByMember($claim, [
        'zelleHolderName' => 'Neema Juma',
        'zelleContact' => 'neema.family@example.com',
    ], null);

    expect($saved)->toBeFalse()
        ->and(gapBell($this->admin))->toBe([])
        ->and(gapBell($profile->user))->toBe([]);
});

test('closing a campaign tells only the members who still owe', function () {
    $campaign = Campaign::factory()->published()->create(['title' => 'Memorial for Closing']);
    $owing = [];

    foreach ([CampaignObligationStatusEnum::Unpaid, CampaignObligationStatusEnum::Rejected, CampaignObligationStatusEnum::Overdue] as $status) {
        $profile = gapMember();
        CampaignObligation::factory()->create([
            'campaign_id' => $campaign->id,
            'member_profile_id' => $profile->id,
            'status' => $status,
        ]);
        $owing[] = $profile->user;
    }

    $others = [];

    foreach ([CampaignObligationStatusEnum::Paid, CampaignObligationStatusEnum::Submitted] as $status) {
        $profile = gapMember();
        CampaignObligation::factory()->create([
            'campaign_id' => $campaign->id,
            'member_profile_id' => $profile->id,
            'status' => $status,
        ]);
        $others[] = $profile->user;
    }

    app(CampaignPublicationService::class)->close($campaign, $this->admin);

    foreach ($owing as $user) {
        $data = $user->notifications()->sole()->data;

        expect($data['title'])->toBe('Campaign closed: Memorial for Closing')
            ->and($data['category'])->toBe('campaigns');
    }

    foreach ($others as $user) {
        expect(gapBell($user))->toBe([]);
    }
});

test('closing a campaign that is not published tells nobody', function () {
    $campaign = Campaign::factory()->create(['status' => 'draft']);
    $profile = gapMember();
    CampaignObligation::factory()->create([
        'campaign_id' => $campaign->id,
        'member_profile_id' => $profile->id,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);

    expect(fn () => app(CampaignPublicationService::class)->close($campaign, $this->admin))
        ->toThrow(ValidationException::class)
        ->and(gapBell($profile->user))->toBe([]);
});

test('recording a visible payout tells the bereaved member, a hidden one does not', function () {
    foreach ([true, false] as $visible) {
        $profile = gapMember();
        $claim = Claim::factory()->create(['member_profile_id' => $profile->id, 'next_of_kin_name' => 'Family Kin']);
        $campaign = Campaign::factory()->published()->create(['claim_id' => $claim->id]);

        app(FundDistributionService::class)->createFromCampaign($campaign, $this->admin, [
            'recipientName' => 'Family Kin',
            'feeSettlement' => FeeSettlementEnum::DeductedFromFunds->value,
            'paymentReference' => 'DIST-1',
            'distributionDate' => now()->toDateString(),
            'recipientVisible' => $visible,
        ]);

        expect(gapBell($profile->user))->toBe($visible ? ['Fund distribution recorded'] : []);
    }
});

test('a payout that is only ready is not announced until it is reconciled', function () {
    $profile = gapMember();
    $claim = Claim::factory()->create(['member_profile_id' => $profile->id, 'next_of_kin_name' => 'Family Kin']);
    $campaign = Campaign::factory()->published()->create(['claim_id' => $claim->id]);

    $distribution = app(FundDistributionService::class)->createFromCampaign($campaign, $this->admin, [
        'recipientName' => 'Family Kin',
        'feeSettlement' => FeeSettlementEnum::DeductedFromFunds->value,
    ]);

    expect($distribution->status)->toBe(FundDistributionStatusEnum::ReadyForDistribution)
        ->and(gapBell($profile->user))->toBe([]);

    app(FundDistributionService::class)->markReconciled($distribution, $this->admin);

    $data = $profile->user->notifications()->sole()->data;

    expect($data['title'])->toBe('Fund distribution recorded')
        ->and($data['category'])->toBe('payments')
        ->and($data['url'])->toBe(route('member.distributions.show', $distribution, false))
        ->and($data['message'])->toContain($campaign->title);
});

test('reconciling an already announced payout does not repeat the notice', function () {
    ['distribution' => $distribution, 'profile' => $profile] = gapDistribution();

    app(FundDistributionService::class)->markReconciled($distribution, $this->admin);

    expect(gapBell($profile->user))->toBe([]);
});

test('showing a payout to the recipient notifies once, hiding it never does', function () {
    ['distribution' => $distribution, 'profile' => $profile] = gapDistribution(['recipient_visible' => false]);
    $service = app(FundDistributionService::class);

    $service->setRecipientVisible($distribution, $this->admin, true);
    expect(gapBell($profile->user))->toBe(['Fund distribution recorded']);

    $service->setRecipientVisible($distribution->fresh(), $this->admin, false);
    $service->setRecipientVisible($distribution->fresh(), $this->admin, true);

    expect($profile->user->notifications()->count())->toBe(2);

    $service->setRecipientVisible($distribution->fresh(), $this->admin, false);

    expect($profile->user->notifications()->count())->toBe(2);
});

test('a payout that is not distributed yet is not announced when it is shown', function () {
    ['distribution' => $distribution, 'profile' => $profile] = gapDistribution([
        'recipient_visible' => false,
        'status' => FundDistributionStatusEnum::ReadyForDistribution,
    ]);

    app(FundDistributionService::class)->setRecipientVisible($distribution, $this->admin, true);

    expect(gapBell($profile->user))->toBe([]);
});

test('only the recipient hears about a payout', function () {
    ['distribution' => $distribution] = gapDistribution(['recipient_visible' => false]);
    $other = gapMember();

    app(FundDistributionService::class)->setRecipientVisible($distribution, $this->admin, true);

    expect(gapBell($other->user))->toBe([])
        ->and(gapBell($this->admin))->toBe([]);
});
