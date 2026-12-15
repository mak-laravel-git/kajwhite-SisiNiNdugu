<?php

use App\Enums\CampaignStatusEnum;
use App\Enums\CampaignVisibilityEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\Campaign;
use App\Models\MemberProfile;
use App\Models\Receipt;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
});

test('home page shows zeroed stats and no campaigns on an empty database', function () {
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/home')
            ->where('stats.members', 0)
            ->where('stats.campaigns', 0)
            ->where('stats.collectedCents', 0)
            ->where('stats.familiesSupported', 0)
            ->has('campaigns', 0));
});

test('home page stats and campaigns come from the database', function () {
    MemberProfile::factory()->count(2)->create(['membership_status' => MembershipStatusEnum::APPROVED]);
    MemberProfile::factory()->create(['membership_status' => MembershipStatusEnum::PENDING_APPROVAL]);

    $published = Campaign::factory()->published()->create();
    Campaign::factory()->published()->create(['visibility' => CampaignVisibilityEnum::MembersOnly]);
    Campaign::factory()->create(['status' => CampaignStatusEnum::Closed]);
    Campaign::factory()->create();

    Receipt::factory()->create(['campaign_id' => $published->id, 'amount_cents' => 1500]);
    Receipt::factory()->create(['amount_cents' => 2000]);

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('stats.members', 2)
            ->where('stats.campaigns', 3)
            ->where('stats.collectedCents', 1500)
            ->where('stats.familiesSupported', 1)
            ->has('campaigns', 1)
            ->where('campaigns.0.id', (string) $published->id));
});
