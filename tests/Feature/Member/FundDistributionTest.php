<?php

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\FeeSettlementEnum;
use App\Enums\RoleEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\Claim;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\FundDistributionService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
});

function memberDistributionSetup(): array
{
    $profile = MemberProfile::factory()->eligible()->create();
    $profile->user->assignRole(RoleEnum::USER->value);

    $other = MemberProfile::factory()->eligible()->create();
    $other->user->assignRole(RoleEnum::USER->value);

    $claim = Claim::factory()->create([
        'member_profile_id' => $profile->id,
        'next_of_kin_name' => 'Family Kin',
    ]);

    $campaign = Campaign::factory()->published()->create([
        'claim_id' => $claim->id,
        'amount_per_member_cents' => 2000,
    ]);

    CampaignObligation::factory()->create([
        'campaign_id' => $campaign->id,
        'amount_due_cents' => 2000,
        'status' => CampaignObligationStatusEnum::Paid,
    ]);

    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    $distribution = app(FundDistributionService::class)->createFromCampaign($campaign, $admin, [
        'recipientName' => 'Family Kin',
        'feeSettlement' => FeeSettlementEnum::DeductedFromFunds->value,
        'paymentReference' => 'MEM-DIST',
        'distributionDate' => now()->toDateString(),
        'recipientVisible' => true,
    ]);

    return compact('profile', 'other', 'distribution', 'admin');
}

test('bereaved member can list and view a visible distribution', function () {
    ['profile' => $profile, 'distribution' => $distribution] = memberDistributionSetup();

    $this->actingAs($profile->user)
        ->get(route('member.distributions.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/distributions/index')
            ->has('distributions', 1)
            ->where('distributions.0.id', (string) $distribution->id));

    $this->actingAs($profile->user)
        ->get(route('member.distributions.show', $distribution))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/distributions/show')
            ->where('distribution.recipientName', 'Family Kin'));
});

test('member cannot view a distribution when visibility is off', function () {
    ['profile' => $profile, 'distribution' => $distribution, 'admin' => $admin] = memberDistributionSetup();

    app(FundDistributionService::class)->setRecipientVisible($distribution, $admin, false);

    $this->actingAs($profile->user)
        ->get(route('member.distributions.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('member/distributions/index')
            ->has('distributions', 0));

    $this->actingAs($profile->user)
        ->get(route('member.distributions.show', $distribution))
        ->assertForbidden();
});

test('unrelated member cannot view another members distribution', function () {
    ['other' => $other, 'distribution' => $distribution] = memberDistributionSetup();

    $this->actingAs($other->user)
        ->get(route('member.distributions.show', $distribution))
        ->assertForbidden();
});
