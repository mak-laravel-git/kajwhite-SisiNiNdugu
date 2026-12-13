<?php

use App\Enums\CampaignObligationStatusEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('mark overdue flips unpaid past due and skips paid and submitted', function () {
    $member = MemberProfile::factory()->probationary()->create();

    $pastDueUnpaid = Campaign::factory()->published()->create([
        'due_at' => now()->subDay(),
    ]);
    $pastDueRejected = Campaign::factory()->published()->create([
        'due_at' => now()->subDay(),
    ]);
    $pastDueSubmitted = Campaign::factory()->published()->create([
        'due_at' => now()->subDay(),
    ]);
    $pastDuePaid = Campaign::factory()->published()->create([
        'due_at' => now()->subDay(),
    ]);
    $stillOpen = Campaign::factory()->published()->create([
        'due_at' => now()->addDays(3),
    ]);

    $unpaidPast = CampaignObligation::factory()->create([
        'campaign_id' => $pastDueUnpaid->id,
        'member_profile_id' => $member->id,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);
    $rejectedPast = CampaignObligation::factory()->create([
        'campaign_id' => $pastDueRejected->id,
        'member_profile_id' => $member->id,
        'status' => CampaignObligationStatusEnum::Rejected,
    ]);
    $submittedPast = CampaignObligation::factory()->create([
        'campaign_id' => $pastDueSubmitted->id,
        'member_profile_id' => $member->id,
        'status' => CampaignObligationStatusEnum::Submitted,
    ]);
    $paidPast = CampaignObligation::factory()->create([
        'campaign_id' => $pastDuePaid->id,
        'member_profile_id' => $member->id,
        'status' => CampaignObligationStatusEnum::Paid,
    ]);
    $unpaidOpen = CampaignObligation::factory()->create([
        'campaign_id' => $stillOpen->id,
        'member_profile_id' => $member->id,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);

    $this->artisan('campaigns:mark-overdue')
        ->assertSuccessful()
        ->expectsOutputToContain('Marked 2 obligation(s) overdue');

    expect($unpaidPast->refresh()->status)->toBe(CampaignObligationStatusEnum::Overdue)
        ->and($rejectedPast->refresh()->status)->toBe(CampaignObligationStatusEnum::Overdue)
        ->and($submittedPast->refresh()->status)->toBe(CampaignObligationStatusEnum::Submitted)
        ->and($paidPast->refresh()->status)->toBe(CampaignObligationStatusEnum::Paid)
        ->and($unpaidOpen->refresh()->status)->toBe(CampaignObligationStatusEnum::Unpaid);
});

test('mark overdue dry-run changes nothing', function () {
    $member = MemberProfile::factory()->probationary()->create();
    $campaign = Campaign::factory()->published()->create([
        'due_at' => now()->subDay(),
    ]);
    $obligation = CampaignObligation::factory()->create([
        'campaign_id' => $campaign->id,
        'member_profile_id' => $member->id,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);

    $this->artisan('campaigns:mark-overdue', ['--dry-run' => true])
        ->assertSuccessful()
        ->expectsOutputToContain('would be marked overdue')
        ->expectsOutputToContain('Dry run');

    expect($obligation->refresh()->status)->toBe(CampaignObligationStatusEnum::Unpaid);
});
