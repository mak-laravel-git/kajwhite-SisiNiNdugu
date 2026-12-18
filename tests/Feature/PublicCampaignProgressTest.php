<?php

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\CampaignVisibilityEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use Inertia\Testing\AssertableInertia as Assert;

function progressCampaign(?int $goal, int $paid, int $unpaid = 0): Campaign
{
    $campaign = Campaign::factory()->published()->create(['goal_amount_cents' => $goal]);
    CampaignObligation::factory()->count($paid)->create([
        'campaign_id' => $campaign->id,
        'amount_due_cents' => 10000,
        'status' => CampaignObligationStatusEnum::Paid,
    ]);
    CampaignObligation::factory()->count($unpaid)->create([
        'campaign_id' => $campaign->id,
        'amount_due_cents' => 10000,
    ]);

    return $campaign;
}

it('shows collected amount and percent on the public list and detail', function () {
    $campaign = progressCampaign(100000, paid: 2, unpaid: 1);

    $this->get('/campaigns')->assertInertia(fn (Assert $page) => $page
        ->where('items.0.goalAmountCents', 100000)
        ->where('items.0.collectedCents', 20000)
        ->where('items.0.progressPercent', 20));

    $this->get("/campaigns/{$campaign->id}")->assertInertia(fn (Assert $page) => $page
        ->where('campaign.collectedCents', 20000)
        ->where('campaign.progressPercent', 20));
});

it('reports zero progress without payments or a goal', function () {
    $noPaid = progressCampaign(100000, paid: 0, unpaid: 1);
    $noGoal = progressCampaign(null, paid: 1);

    $this->get("/campaigns/{$noPaid->id}")->assertInertia(fn (Assert $page) => $page
        ->where('campaign.collectedCents', 0)
        ->where('campaign.progressPercent', 0));

    $this->get("/campaigns/{$noGoal->id}")->assertInertia(fn (Assert $page) => $page
        ->where('campaign.goalAmountCents', null)
        ->where('campaign.progressPercent', 0));
});

it('caps progress at one hundred percent', function () {
    $campaign = progressCampaign(10000, paid: 3);

    $this->get("/campaigns/{$campaign->id}")->assertInertia(fn (Assert $page) => $page
        ->where('campaign.progressPercent', 100));
});

it('still hides members-only campaigns', function () {
    $campaign = Campaign::factory()->published()->create(['visibility' => CampaignVisibilityEnum::MembersOnly]);

    $this->get("/campaigns/{$campaign->id}")->assertNotFound();
});

it('includes progress on the home page featured campaigns', function () {
    progressCampaign(100000, paid: 1);

    $this->get('/')->assertInertia(fn (Assert $page) => $page
        ->where('campaigns.0.collectedCents', 10000)
        ->where('campaigns.0.progressPercent', 10));
});
