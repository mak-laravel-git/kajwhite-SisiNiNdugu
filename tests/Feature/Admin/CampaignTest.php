<?php

use App\Enums\CampaignStatusEnum;
use App\Enums\ClaimStatusEnum;
use App\Enums\RoleEnum;
use App\Models\Campaign;
use App\Models\Claim;
use App\Models\MemberProfile;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

function approvedClaimForCampaign(): Claim
{
    $profile = MemberProfile::factory()->eligible()->create();
    $profile->user->assignRole(RoleEnum::USER->value);

    return Claim::factory()->status(ClaimStatusEnum::APPROVED)->create([
        'member_profile_id' => $profile->id,
        'created_by' => $profile->user_id,
    ]);
}

test('an admin creates and publishes a campaign from an approved claim', function () {
    MemberProfile::factory()->probationary()->create(['membership_number' => 10]);
    MemberProfile::factory()->eligible()->create(['membership_number' => 11]);
    $claim = approvedClaimForCampaign();

    $this->actingAs($this->admin)
        ->post(route('admin.campaigns.store'), [
            'claimId' => $claim->id,
            'title' => 'Support for Amina',
            'publicDescription' => 'Community support after a qualifying loss.',
            'privateNotes' => 'Internal note',
            'amountPerMemberCents' => 2000,
            'announcementAt' => now()->toDateString(),
            'collectionMethod' => 'direct_family',
            'authorizedDestination' => null,
            'visibility' => 'public',
            'publish' => true,
        ])
        ->assertRedirect();

    $campaign = Campaign::firstOrFail();

    expect($campaign->status)->toBe(CampaignStatusEnum::Published)
        ->and($campaign->claim_id)->toBe($claim->id)
        ->and($campaign->obligations)->toHaveCount(3)
        ->and($claim->fresh()->status)->toBe(ClaimStatusEnum::CAMPAIGN_CREATED);

    $this->actingAs($this->admin)
        ->get(route('admin.campaigns.show', $campaign))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/campaigns/show')
            ->where('campaign.title', 'Support for Amina')
            ->has('obligations', 3));
});

test('publishing twice does not duplicate obligations', function () {
    MemberProfile::factory()->eligible()->create(['membership_number' => 20]);
    $claim = approvedClaimForCampaign();

    $this->actingAs($this->admin)->post(route('admin.campaigns.store'), [
        'claimId' => $claim->id,
        'title' => 'Draft first',
        'publicDescription' => 'Description',
        'amountPerMemberCents' => 2000,
        'announcementAt' => now()->toDateString(),
        'collectionMethod' => 'snn',
        'visibility' => 'members_only',
        'publish' => false,
    ])->assertRedirect();

    $campaign = Campaign::firstOrFail();

    $this->actingAs($this->admin)->post(route('admin.campaigns.publish', $campaign))->assertRedirect();
    $this->actingAs($this->admin)->post(route('admin.campaigns.publish', $campaign))->assertRedirect();

    expect($campaign->fresh()->obligations)->toHaveCount(2)
        ->and($claim->fresh()->status)->toBe(ClaimStatusEnum::CAMPAIGN_CREATED);
});

test('public pages only show published public campaigns', function () {
    $public = Campaign::factory()->published()->create([
        'title' => 'Public Campaign',
        'visibility' => 'public',
        'created_by' => $this->admin->id,
    ]);
    Campaign::factory()->published()->create([
        'title' => 'Members Only',
        'visibility' => 'members_only',
        'created_by' => $this->admin->id,
    ]);
    Campaign::factory()->create([
        'title' => 'Still Draft',
        'created_by' => $this->admin->id,
    ]);

    $this->get(route('public.campaigns.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('items', 1)
            ->where('items.0.title', 'Public Campaign'));

    $this->get(route('public.campaigns.show', $public))->assertOk();
});

test('members see their own obligations on campaigns', function () {
    $profile = MemberProfile::factory()->eligible()->create(['membership_number' => 55]);
    $profile->user->assignRole(RoleEnum::USER->value);

    $campaign = Campaign::factory()->published()->create([
        'created_by' => $this->admin->id,
        'visibility' => 'members_only',
    ]);
    $campaign->obligations()->create([
        'member_profile_id' => $profile->id,
        'amount_due_cents' => 2000,
        'status' => 'unpaid',
    ]);

    $this->actingAs($profile->user)
        ->get(route('member.campaigns.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('campaigns', 1)
            ->where('campaigns.0.myObligation.status', 'unpaid'));
});

test('only members who had joined by the date of loss owe a contribution', function () {
    $claim = approvedClaimForCampaign();
    $joinedBefore = MemberProfile::factory()->eligible()->create(['membership_number' => 30]);
    $joinedOnTheDay = MemberProfile::factory()->probationary()->create(['membership_number' => 31, 'approved_at' => $claim->date_of_death->copy()->setTime(18, 0)]);
    $joinedAfter = MemberProfile::factory()->probationary()->create(['membership_number' => 32, 'approved_at' => $claim->date_of_death->copy()->addDay()]);

    $this->actingAs($this->admin)->post(route('admin.campaigns.store'), [
        'claimId' => $claim->id,
        'title' => 'Cohort',
        'publicDescription' => 'Description',
        'amountPerMemberCents' => 2000,
        'announcementAt' => now()->toDateString(),
        'collectionMethod' => 'snn',
        'visibility' => 'public',
        'publish' => true,
    ])->assertRedirect();

    $campaign = Campaign::firstOrFail();

    expect($campaign->obligations->pluck('member_profile_id'))
        ->toContain($joinedBefore->id, $joinedOnTheDay->id)
        ->not->toContain($joinedAfter->id)
        ->and($campaign->due_at->toDateTimeString())
        ->toBe(now()->addDays(Campaign::deadlineDays())->endOfDay()->toDateTimeString());
});
