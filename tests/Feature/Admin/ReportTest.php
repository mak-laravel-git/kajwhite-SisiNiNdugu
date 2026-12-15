<?php

use App\Enums\CampaignCollectionMethodEnum;
use App\Enums\CampaignObligationStatusEnum;
use App\Enums\RoleEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\FundDistribution;
use App\Models\JoiningFeeObligation;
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

function reportMember(string $name, int $number, array $attributes = []): MemberProfile
{
    return MemberProfile::factory()->eligible()->create([
        'user_id' => User::factory()->create(['name' => $name])->id,
        'membership_number' => $number,
        ...$attributes,
    ]);
}

function reportCampaign(array $attributes = []): Campaign
{
    return Campaign::factory()->published()->create([
        'due_at' => now()->addDays(5)->endOfDay()->startOfSecond(),
        ...$attributes,
    ]);
}

function reportObligation(Campaign $campaign, MemberProfile $profile, CampaignObligationStatusEnum $status): CampaignObligation
{
    return CampaignObligation::factory()->create([
        'campaign_id' => $campaign->id,
        'member_profile_id' => $profile->id,
        'amount_due_cents' => 2000,
        'status' => $status,
    ]);
}

test('the members report pages real members and filters them', function () {
    foreach (range(1, 17) as $number) {
        reportMember("Member {$number}", $number, ['state' => $number === 1 ? 'Virginia' : 'Maryland']);
    }

    $this->actingAs($this->admin)
        ->get(route('admin.reports.members'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/reports/members')
            ->has('rows', 15)
            ->where('rows.0.1', 'Member 1')
            ->where('pagination.total', 17)
            ->where('stats.0.value', 17)
            ->where('stats.1.value', 17));

    $this->actingAs($this->admin)
        ->get(route('admin.reports.members', ['page' => 2]))
        ->assertInertia(fn (Assert $page) => $page->has('rows', 2)->where('stats.0.value', 17));

    $this->actingAs($this->admin)
        ->get(route('admin.reports.members', ['state' => 'Virginia', 'search' => 'Member']))
        ->assertInertia(fn (Assert $page) => $page->has('rows', 1)->where('stats.0.value', 1));

    $this->actingAs($this->admin)
        ->get(route('admin.reports.members', ['from' => now()->addDay()->toDateString(), 'status' => 'nonsense']))
        ->assertInertia(fn (Assert $page) => $page->has('rows', 0)->where('filters.status', ''));
});

test('the contribution and campaign reports total the same records', function () {
    $campaign = reportCampaign();
    reportObligation($campaign, reportMember('Paid Member', 1), CampaignObligationStatusEnum::Paid);
    reportObligation($campaign, reportMember('Open Member', 2), CampaignObligationStatusEnum::Unpaid);
    $old = reportCampaign(['due_at' => now()->subDays(3)->endOfDay()->startOfSecond()]);
    reportObligation($old, reportMember('Late Member', 3), CampaignObligationStatusEnum::Unpaid);

    $this->actingAs($this->admin)
        ->get(route('admin.reports.contributions'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('rows', 3)
            ->where('stats.1.value', '$20.00')
            ->where('stats.2.value', '$40.00')
            ->where('chart.data.2.value', 1)
            ->where('chart.data.3.value', 1));

    $this->actingAs($this->admin)
        ->get(route('admin.reports.contributions', ['status' => 'overdue']))
        ->assertInertia(fn (Assert $page) => $page->has('rows', 1)->where('rows.0.0', 'Late Member')->where('rows.0.3', 'Overdue'));

    $this->actingAs($this->admin)
        ->get(route('admin.reports.contributions', ['status' => 'unpaid', 'campaign' => $campaign->id]))
        ->assertInertia(fn (Assert $page) => $page->has('rows', 1)->where('rows.0.0', 'Open Member'));

    $this->actingAs($this->admin)
        ->get(route('admin.reports.campaigns'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('rows', 2)
            ->where('rows.1.3', '1/2')
            ->where('rows.1.4', '$20.00')
            ->where('rows.1.5', '$20.00')
            ->where('stats.3.value', '$20.00'));
});

test('the joining fee and distribution reports read the database', function () {
    JoiningFeeObligation::factory()->verified()->create();
    JoiningFeeObligation::factory()->submitted()->create();
    FundDistribution::factory()->create(['verified_contributions_count' => 10, 'administrative_fee_cents' => 1000, 'distributed_amount_cents' => 19000]);
    FundDistribution::factory()->create(['collection_method' => CampaignCollectionMethodEnum::Snn]);

    $this->actingAs($this->admin)
        ->get(route('admin.reports.joining-fees'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('rows', 2)
            ->where('stats.1.value', 1)
            ->where('stats.3.value', '$20.00'));

    $this->actingAs($this->admin)
        ->get(route('admin.reports.distributions', ['method' => 'direct_family']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('rows', 1)
            ->where('stats.3.value', '$190.00')
            ->where('stats.4.value', '$10.00'));

    $this->actingAs($this->admin)
        ->get(route('admin.reports.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('summary.joiningFeesCents', 2000)
            ->where('summary.members', MemberProfile::query()->count()));
});

test('the export has every filtered row and neutralises formulas', function () {
    reportMember('=cmd()', 1);

    foreach (range(2, 20) as $number) {
        reportMember("Member {$number}", $number);
    }

    $csv = $this->actingAs($this->admin)
        ->get(route('admin.reports.export', 'members'))
        ->assertDownload('snn-members-report-'.now()->toDateString().'.csv')
        ->streamedContent();

    expect(substr_count(trim($csv), "\n"))->toBe(20)
        ->and($csv)->toContain("'=cmd()")->toContain('Member 20');
});

test('every report export downloads', function (string $report) {
    $this->actingAs($this->admin)->get(route('admin.reports.export', $report))->assertOk();
})->with(['members', 'contributions', 'campaigns', 'joining-fees', 'distributions']);

test('members cannot see or export reports', function () {
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::USER->value);

    $this->actingAs($user)->get(route('admin.reports.members'))->assertForbidden();
    $this->actingAs($user)->get(route('admin.reports.export', 'members'))->assertForbidden();
});

test('administrative fees are paged while the totals cover every record', function () {
    FundDistribution::factory()->count(17)->create(['verified_contributions_count' => 2, 'administrative_fee_cents' => 200]);

    $this->actingAs($this->admin)
        ->get(route('admin.administrative-fees', ['page' => 2]))
        ->assertInertia(fn (Assert $page) => $page
            ->has('items', 2)
            ->where('pagination.total', 17)
            ->where('totalFeeCents', 3400)
            ->where('verifiedContributionsTotal', 34));
});

test('campaign contributions are paged while the counts cover every record', function () {
    $campaign = reportCampaign();

    foreach (range(1, 17) as $number) {
        reportObligation($campaign, reportMember("Member {$number}", $number), CampaignObligationStatusEnum::Paid);
    }

    $this->actingAs($this->admin)
        ->get(route('admin.campaigns.contributions', ['campaign' => $campaign, 'page' => 2]))
        ->assertInertia(fn (Assert $page) => $page
            ->has('contributions', 2)
            ->where('pagination.total', 17)
            ->where('stats.paid', 17));
});
