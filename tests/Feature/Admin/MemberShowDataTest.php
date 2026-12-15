<?php

use App\Enums\RoleEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\Claim;
use App\Models\JoiningFeeObligation;
use App\Models\MemberProfile;
use App\Models\Receipt;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    $this->admin = User::factory()->create()->assignRole(RoleEnum::ADMIN->value);
});

test('member detail passes the member own fee, contributions, receipts and claims', function () {
    $profile = MemberProfile::factory()->create();
    JoiningFeeObligation::factory()->verified()->create(['member_profile_id' => $profile->id]);
    $obligation = CampaignObligation::factory()->create([
        'member_profile_id' => $profile->id,
        'campaign_id' => Campaign::factory()->published(),
    ]);
    Receipt::factory()->forCampaignObligation($obligation)->create();
    Claim::factory()->create(['member_profile_id' => $profile->id]);

    $other = MemberProfile::factory()->create();
    Claim::factory()->create(['member_profile_id' => $other->id]);
    Receipt::factory()->create(['member_profile_id' => $other->id]);

    $this->actingAs($this->admin)
        ->get(route('admin.members.show', $profile))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/members/show')
            ->where('joiningFee.status', 'verified')
            ->has('contributions', 1)
            ->has('receipts', 1)
            ->has('claims', 1));
});

test('member detail has empty lists for a member with no activity', function () {
    $profile = MemberProfile::factory()->create();

    $this->actingAs($this->admin)
        ->get(route('admin.members.show', $profile))
        ->assertInertia(fn (Assert $page) => $page
            ->where('joiningFee', null)
            ->has('contributions', 0)
            ->has('receipts', 0)
            ->has('claims', 0));
});
