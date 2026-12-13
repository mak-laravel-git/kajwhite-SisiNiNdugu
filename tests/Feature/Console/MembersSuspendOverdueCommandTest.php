<?php

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('suspend overdue after grace when obligation remains unpaid', function () {
    $grace = MemberProfile::suspensionGraceDays();
    $member = MemberProfile::factory()->eligible()->create([
        'membership_number' => 42,
    ]);
    $campaign = Campaign::factory()->published()->create([
        'due_at' => now()->subDays($grace + 1),
    ]);
    CampaignObligation::factory()->create([
        'campaign_id' => $campaign->id,
        'member_profile_id' => $member->id,
        'status' => CampaignObligationStatusEnum::Overdue,
    ]);

    $this->artisan('members:suspend-overdue')
        ->assertSuccessful()
        ->expectsOutputToContain('Suspended 1 member(s)');

    $member->refresh();

    expect($member->membership_status)->toBe(MembershipStatusEnum::SUSPENDED)
        ->and($member->eligibility_status)->toBe(EligibilityStatusEnum::NOT_ELIGIBLE)
        ->and($member->suspended_at)->not->toBeNull()
        ->and($member->suspension_reason)->toBe('overdue_contributions')
        ->and(MembershipEvent::query()->where('type', MembershipEvent::TYPE_SUSPENDED)->count())->toBe(1)
        ->and(AdminActivity::query()->whereNull('admin_id')->where('action', 'Suspended member for overdue contributions')->count())->toBe(1);
});

test('suspend overdue skips paid members and those still inside grace', function () {
    $grace = MemberProfile::suspensionGraceDays();

    $paidMember = MemberProfile::factory()->eligible()->create();
    $paidCampaign = Campaign::factory()->published()->create([
        'due_at' => now()->subDays($grace + 1),
    ]);
    CampaignObligation::factory()->create([
        'campaign_id' => $paidCampaign->id,
        'member_profile_id' => $paidMember->id,
        'status' => CampaignObligationStatusEnum::Paid,
    ]);

    $insideGrace = MemberProfile::factory()->eligible()->create();
    $recentCampaign = Campaign::factory()->published()->create([
        'due_at' => now()->subDays(max(0, $grace - 1)),
    ]);
    CampaignObligation::factory()->create([
        'campaign_id' => $recentCampaign->id,
        'member_profile_id' => $insideGrace->id,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);

    $submittedOnly = MemberProfile::factory()->eligible()->create();
    $submittedCampaign = Campaign::factory()->published()->create([
        'due_at' => now()->subDays($grace + 1),
    ]);
    CampaignObligation::factory()->create([
        'campaign_id' => $submittedCampaign->id,
        'member_profile_id' => $submittedOnly->id,
        'status' => CampaignObligationStatusEnum::Submitted,
    ]);

    $this->artisan('members:suspend-overdue')
        ->assertSuccessful()
        ->expectsOutputToContain('No approved members qualify');

    expect($paidMember->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($insideGrace->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($submittedOnly->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and(MembershipEvent::count())->toBe(0);
});

test('suspend overdue dry-run changes nothing', function () {
    $grace = MemberProfile::suspensionGraceDays();
    $member = MemberProfile::factory()->eligible()->create();
    $campaign = Campaign::factory()->published()->create([
        'due_at' => now()->subDays($grace + 1),
    ]);
    CampaignObligation::factory()->create([
        'campaign_id' => $campaign->id,
        'member_profile_id' => $member->id,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);

    $this->artisan('members:suspend-overdue', ['--dry-run' => true])
        ->assertSuccessful()
        ->expectsOutputToContain('would be suspended')
        ->expectsOutputToContain('Dry run');

    expect($member->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($member->suspended_at)->toBeNull()
        ->and(MembershipEvent::count())->toBe(0);
});

test('suspend overdue does not touch removed members', function () {
    $grace = MemberProfile::suspensionGraceDays();
    $removed = MemberProfile::factory()->removed()->create();
    $campaign = Campaign::factory()->published()->create([
        'due_at' => now()->subDays($grace + 1),
    ]);
    CampaignObligation::factory()->create([
        'campaign_id' => $campaign->id,
        'member_profile_id' => $removed->id,
        'status' => CampaignObligationStatusEnum::Overdue,
    ]);

    $this->artisan('members:suspend-overdue')
        ->assertSuccessful()
        ->expectsOutputToContain('No approved members qualify');

    expect($removed->refresh()->membership_status)->toBe(MembershipStatusEnum::REMOVED);
});
