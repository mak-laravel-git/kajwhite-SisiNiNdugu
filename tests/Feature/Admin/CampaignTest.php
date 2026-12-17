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
use Illuminate\Testing\TestResponse;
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
            'goalAmountCents' => 2000,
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
        ->and($campaign->obligations)->toHaveCount(2)
        ->and($claim->fresh()->status)->toBe(ClaimStatusEnum::CAMPAIGN_CREATED);

    $this->actingAs($this->admin)
        ->get(route('admin.campaigns.show', $campaign))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/campaigns/show')
            ->where('campaign.title', 'Support for Amina')
            ->has('obligations', 2));
});

test('publishing twice does not duplicate obligations', function () {
    MemberProfile::factory()->eligible()->create(['membership_number' => 20]);
    $claim = approvedClaimForCampaign();

    $this->actingAs($this->admin)->post(route('admin.campaigns.store'), [
        'claimId' => $claim->id,
        'title' => 'Draft first',
        'publicDescription' => 'Description',
        'goalAmountCents' => 2000,
        'announcementAt' => now()->toDateString(),
        'collectionMethod' => 'snn',
        'visibility' => 'members_only',
        'publish' => false,
    ])->assertRedirect();

    $campaign = Campaign::firstOrFail();

    $this->actingAs($this->admin)->post(route('admin.campaigns.publish', $campaign))->assertRedirect();
    $this->actingAs($this->admin)->post(route('admin.campaigns.publish', $campaign))->assertRedirect();

    expect($campaign->fresh()->obligations)->toHaveCount(1)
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

function publishGoal(Claim $claim, User $admin, int $goalCents): TestResponse
{
    return test()->actingAs($admin)->post(route('admin.campaigns.store'), [
        'claimId' => $claim->id,
        'title' => 'Goal',
        'publicDescription' => 'Description',
        'goalAmountCents' => $goalCents,
        'announcementAt' => now()->toDateString(),
        'collectionMethod' => 'snn',
        'visibility' => 'public',
        'publish' => true,
    ]);
}

test('the goal is shared between approved members, without the bereaved one', function (int $members, int $share) {
    $claim = approvedClaimForCampaign();
    MemberProfile::factory()->count($members)->eligible()->sequence(fn ($sequence) => ['membership_number' => 1000 + $sequence->index])->create();

    publishGoal($claim, $this->admin, 1_500_000)->assertSessionHasNoErrors();

    $campaign = Campaign::sole();

    expect($campaign->goal_amount_cents)->toBe(1_500_000)
        ->and($campaign->expected_contributors)->toBe($members)
        ->and($campaign->amount_per_member_cents)->toBe($share)
        ->and($campaign->obligations()->pluck('amount_due_cents')->unique()->all())->toBe([$share])
        ->and($campaign->obligations()->where('member_profile_id', $claim->member_profile_id)->exists())->toBeFalse();
})->with([
    '300 members' => [300, 5000],
    '303 members, rounded up' => [303, 4951],
]);

test('who joined before publishing owes, who joins afterwards does not change anything', function () {
    $claim = approvedClaimForCampaign();
    $joinedAfterTheLoss = MemberProfile::factory()->probationary()->create(['membership_number' => 32, 'approved_at' => now()]);

    publishGoal($claim, $this->admin, 10_000)->assertSessionHasNoErrors();

    $later = MemberProfile::factory()->eligible()->create(['membership_number' => 33]);
    $campaign = Campaign::sole();
    $this->actingAs($this->admin)->post(route('admin.campaigns.publish', $campaign));

    expect($campaign->obligations()->pluck('member_profile_id')->all())->toBe([$joinedAfterTheLoss->id])
        ->not->toContain($later->id)
        ->and($campaign->refresh()->amount_per_member_cents)->toBe(10_000)
        ->and($campaign->due_at->toDateTimeString())
        ->toBe(now()->addDays(Campaign::deadlineDays())->endOfDay()->toDateTimeString());
});

test('nothing is created when there is nobody to share the goal', function () {
    $claim = approvedClaimForCampaign();

    publishGoal($claim, $this->admin, 10_000)->assertSessionHasErrors('campaign');

    expect(Campaign::count())->toBe(0)
        ->and($claim->fresh()->status)->toBe(ClaimStatusEnum::APPROVED);
});

test('a goal is required', function () {
    publishGoal(approvedClaimForCampaign(), $this->admin, 0)->assertSessionHasErrors('goalAmountCents');
});
