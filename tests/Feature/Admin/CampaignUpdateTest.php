<?php

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\CampaignStatusEnum;
use App\Enums\RoleEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\CampaignUpdatedNotification;
use App\Services\FundDistributionService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Notification::fake();

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

function termsCampaign(array $attributes = []): Campaign
{
    return Campaign::factory()->published()->create([
        'amount_per_member_cents' => 2000,
        'announcement_at' => now()->subDays(10)->startOfDay(),
        'due_at' => now()->subDays(3)->endOfDay()->startOfSecond(),
        ...$attributes,
    ]);
}

function termsObligation(Campaign $campaign, CampaignObligationStatusEnum $status, ?string $rejection = null): CampaignObligation
{
    $user = User::factory()->create();
    $user->assignRole(RoleEnum::USER->value);

    return CampaignObligation::factory()->create([
        'campaign_id' => $campaign->id,
        'member_profile_id' => MemberProfile::factory()->eligible()->create(['user_id' => $user->id])->id,
        'amount_due_cents' => 2000,
        'status' => $status,
        'rejection_reason' => $rejection,
        'overdue_reminded_at' => now()->subDay(),
    ]);
}

test('changing the amount leaves sent payments alone, keeps history and notifies the members', function () {
    $campaign = termsCampaign();
    $overdue = termsObligation($campaign, CampaignObligationStatusEnum::Overdue);
    $paid = termsObligation($campaign, CampaignObligationStatusEnum::Paid);
    $submitted = termsObligation($campaign, CampaignObligationStatusEnum::Submitted);

    $this->actingAs($this->admin)
        ->put(route('admin.campaigns.update', $campaign), [
            'amountPerMemberCents' => 3000,
            'dueDate' => $campaign->due_at->toDateString(),
            'reason' => 'Fewer members',
        ])
        ->assertRedirect(route('admin.campaigns.show', $campaign));

    expect($campaign->refresh()->amount_per_member_cents)->toBe(3000)
        ->and($overdue->refresh()->amount_due_cents)->toBe(3000)
        ->and($overdue->status)->toBe(CampaignObligationStatusEnum::Overdue)
        ->and($paid->refresh()->amount_due_cents)->toBe(2000)
        ->and($submitted->refresh()->amount_due_cents)->toBe(2000);

    $revision = $campaign->revisions()->sole();

    expect($revision->old_amount_cents)->toBe(2000)
        ->and($revision->new_amount_cents)->toBe(3000)
        ->and($revision->reason)->toBe('Fewer members')
        ->and($revision->changed_by)->toBe($this->admin->id);

    Notification::assertSentTimes(CampaignUpdatedNotification::class, 3);

    // Money already collected is still counted at what was paid.
    expect(app(FundDistributionService::class)->totalsForCampaign($campaign))
        ->toMatchArray(['totalCollectedCents' => 2000, 'totalExpectedCents' => 7000]);
});

test('a later deadline takes overdue members back and re-arms the reminders', function () {
    $campaign = termsCampaign();
    $overdue = termsObligation($campaign, CampaignObligationStatusEnum::Overdue);
    $rejected = termsObligation($campaign, CampaignObligationStatusEnum::Overdue, 'Blurry');
    $newDate = now()->addDays(5)->toDateString();

    $this->actingAs($this->admin)
        ->put(route('admin.campaigns.update', $campaign), ['amountPerMemberCents' => 2000, 'dueDate' => $newDate])
        ->assertSessionHasNoErrors();

    expect($campaign->refresh()->due_at->toDateString())->toBe($newDate)
        ->and($campaign->due_at->format('H:i:s'))->toBe('23:59:59')
        ->and($overdue->refresh()->status)->toBe(CampaignObligationStatusEnum::Unpaid)
        ->and($overdue->overdue_reminded_at)->toBeNull()
        ->and($rejected->refresh()->status)->toBe(CampaignObligationStatusEnum::Rejected);
});

test('bad or unchanged terms save nothing', function () {
    $campaign = termsCampaign();
    termsObligation($campaign, CampaignObligationStatusEnum::Unpaid);
    $this->actingAs($this->admin);

    $this->put(route('admin.campaigns.update', $campaign), ['amountPerMemberCents' => 2000, 'dueDate' => now()->subDay()->toDateString()])
        ->assertSessionHasErrors('dueDate');
    $this->put(route('admin.campaigns.update', $campaign), ['amountPerMemberCents' => 0])
        ->assertSessionHasErrors('amountPerMemberCents');
    $this->put(route('admin.campaigns.update', $campaign), ['amountPerMemberCents' => 2000, 'dueDate' => $campaign->due_at->toDateString()])
        ->assertSessionHasNoErrors();

    expect($campaign->revisions()->count())->toBe(0);
    Notification::assertNothingSent();
});

test('a draft takes a new amount quietly and a closed campaign cannot be changed', function () {
    $draft = termsCampaign(['status' => CampaignStatusEnum::Draft]);
    $closed = termsCampaign(['status' => CampaignStatusEnum::Closed]);
    $this->actingAs($this->admin);

    $this->put(route('admin.campaigns.update', $draft), ['amountPerMemberCents' => 4000])->assertSessionHasNoErrors();
    $this->put(route('admin.campaigns.update', $closed), ['amountPerMemberCents' => 4000])->assertSessionHasErrors('campaign');
    $this->get(route('admin.campaigns.edit', $closed))->assertNotFound();

    expect($draft->refresh()->amount_per_member_cents)->toBe(4000)
        ->and($closed->refresh()->amount_per_member_cents)->toBe(2000);
    Notification::assertNothingSent();
});

test('the edit page shows the campaign and only admins may use it', function () {
    $campaign = termsCampaign();

    $this->actingAs($this->admin)
        ->get(route('admin.campaigns.edit', $campaign))
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/campaigns/edit')
            ->where('campaign.amountPerMemberCents', 2000)
            ->has('history', 0));

    $member = termsObligation($campaign, CampaignObligationStatusEnum::Unpaid)->memberProfile->user;

    $this->actingAs($member)
        ->put(route('admin.campaigns.update', $campaign), ['amountPerMemberCents' => 100])
        ->assertForbidden();
});
