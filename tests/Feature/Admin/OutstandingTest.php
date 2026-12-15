<?php

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\RoleEnum;
use App\Models\AdminActivity;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use App\Models\Receipt;
use App\Models\User;
use App\Notifications\ContributionReminderNotification;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

function owingMember(string $name, int $number): MemberProfile
{
    $user = User::factory()->create(['name' => $name]);
    $user->assignRole(RoleEnum::USER->value);

    return MemberProfile::factory()->eligible()->create(['user_id' => $user->id, 'membership_number' => $number]);
}

function obligationDue(MemberProfile $profile, int $dueInDays, CampaignObligationStatusEnum $status): CampaignObligation
{
    return CampaignObligation::factory()->create([
        'campaign_id' => Campaign::factory()->published()->create(['due_at' => now()->addDays($dueInDays)->endOfDay()->startOfSecond()])->id,
        'member_profile_id' => $profile->id,
        'amount_due_cents' => 2000,
        'status' => $status,
    ]);
}

test('the outstanding page shows owed records with days overdue and never paid ones', function () {
    $late = obligationDue(owingMember('Late Member', 1), -3, CampaignObligationStatusEnum::Overdue);
    obligationDue(owingMember('Open Member', 2), 5, CampaignObligationStatusEnum::Unpaid);
    obligationDue(owingMember('Waiting Member', 3), -1, CampaignObligationStatusEnum::Submitted);
    obligationDue(owingMember('Paid Member', 4), -9, CampaignObligationStatusEnum::Paid);

    $this->actingAs($this->admin)
        ->get(route('admin.outstanding'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('items', 2)
            ->where('items.0.memberName', 'Late Member')
            ->where('items.0.daysOverdue', 3)
            ->where('items.1.daysOverdue', 0)
            ->where('summary', ['records' => 2, 'overdue' => 1, 'totalCents' => 4000]));

    $this->actingAs($this->admin)
        ->get(route('admin.outstanding', ['status' => 'submitted']))
        ->assertInertia(fn (Assert $page) => $page->has('items', 1)->where('items.0.memberName', 'Waiting Member'));

    $this->actingAs($this->admin)
        ->get(route('admin.outstanding', ['campaign' => $late->campaign_id]))
        ->assertInertia(fn (Assert $page) => $page->has('items', 1)->where('items.0.id', (string) $late->id));
});

test('the outstanding report and dashboard use the same records', function () {
    obligationDue(owingMember('Late Member', 1), -3, CampaignObligationStatusEnum::Unpaid);
    $paid = obligationDue(owingMember('Paid Member', 2), 3, CampaignObligationStatusEnum::Paid);
    Receipt::factory()->create([
        'member_profile_id' => $paid->member_profile_id,
        'campaign_obligation_id' => $paid->id,
        'campaign_id' => $paid->campaign_id,
        'amount_cents' => 2000,
        'paid_at' => now()->toDateString(),
    ]);

    $this->actingAs($this->admin)
        ->get(route('admin.reports.outstanding'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('rows', 1)
            ->where('summary.overdue', 1));

    $this->actingAs($this->admin)
        ->get(route('admin.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('contributionOverview.statusCounts', ['paid' => 1, 'unpaid' => 0, 'overdue' => 1, 'pending' => 0])
            ->where('contributionOverview.verifiedTotalCents', 2000)
            ->where('contributionOverview.monthly.5.amount', 20)
            ->has('contributionOverview.overdue', 1)
            ->where('contributionOverview.activeCampaigns', 2));
});

test('the export contains the filtered records and neutralises formulas', function () {
    obligationDue(owingMember('=cmd()', 1), -3, CampaignObligationStatusEnum::Overdue);

    $csv = $this->actingAs($this->admin)
        ->get(route('admin.outstanding.export'))
        ->assertDownload('snn-outstanding-'.now()->toDateString().'.csv')
        ->streamedContent();

    expect($csv)->toContain("'=cmd()")->toContain('20.00');
});

test('a reminder is emailed at most once a day and only for owed money', function () {
    Notification::fake();
    $profile = owingMember('Late Member', 1);
    $owed = obligationDue($profile, -3, CampaignObligationStatusEnum::Overdue);
    $paid = obligationDue($profile, -3, CampaignObligationStatusEnum::Paid);

    $this->actingAs($this->admin)->post(route('admin.outstanding.remind', $owed))->assertRedirect();
    $this->actingAs($this->admin)->post(route('admin.outstanding.remind', $owed))->assertRedirect();
    $this->actingAs($this->admin)->post(route('admin.outstanding.remind', $paid))->assertRedirect();

    Notification::assertSentToTimes($profile->user, ContributionReminderNotification::class, 1);
    expect($owed->fresh()->last_reminded_at)->not->toBeNull()
        ->and(AdminActivity::query()->where('action', 'Sent contribution reminder')->count())->toBe(1);

    $mail = (new ContributionReminderNotification($owed->fresh()))->toMail($profile->user);
    expect($mail->subject)->toBe('Your contribution is overdue');
});

test('members cannot export or send reminders', function () {
    Notification::fake();
    $profile = owingMember('Late Member', 1);
    $owed = obligationDue($profile, -3, CampaignObligationStatusEnum::Overdue);

    $this->actingAs($profile->user)->get(route('admin.outstanding.export'))->assertForbidden();
    $this->actingAs($profile->user)->post(route('admin.outstanding.remind', $owed))->assertForbidden();

    Notification::assertNothingSent();
});

test('a member sees their own outstanding policy, suspension date and dashboard numbers', function () {
    $profile = owingMember('Late Member', 1);
    obligationDue($profile, -3, CampaignObligationStatusEnum::Overdue);
    obligationDue(owingMember('Someone Else', 2), -3, CampaignObligationStatusEnum::Overdue);

    $this->actingAs($profile->user)
        ->get(route('member.outstanding'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('contributions', 1)
            ->where('contributions.0.daysOverdue', 3)
            ->where('contributions.0.suspendsOn', fn ($date) => str_starts_with($date, now()->addDays(4)->toDateString()))
            ->where('policy.graceDays', 7)
            ->where('suspended', false));

    $this->actingAs($profile->user)
        ->get(route('member.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('contributionSummary', ['totalPaidCents' => 0, 'outstandingCount' => 1, 'overdueCount' => 1, 'pendingCount' => 0])
            ->has('activeCampaigns', 2));
});

test('the dashboard counts a past-due member once and never as eligible', function () {
    obligationDue(owingMember('Late Member', 1), -3, CampaignObligationStatusEnum::Unpaid);
    obligationDue(owingMember('Open Member', 2), 5, CampaignObligationStatusEnum::Unpaid);
    MemberProfile::factory()->overdue()->create(['membership_number' => 3]);
    MemberProfile::factory()->probationary()->create(['membership_number' => 4]);
    MemberProfile::factory()->create();
    MemberProfile::factory()->create(['membership_status' => 'removed', 'membership_number' => 5]);

    $this->actingAs($this->admin)
        ->get(route('admin.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('memberStats.totalMembers', 4)
            ->where('memberStats.overdue', 2)
            ->where('memberStats.eligible', 1)
            ->where('memberStats.probationary', 1)
            ->where('memberStats.pending', 1)
            ->where('memberStats.removed', 1));
});

test('the dashboard lists the most overdue contributions first and reports the totals', function () {
    obligationDue(owingMember('Recent', 1), -2, CampaignObligationStatusEnum::Overdue);
    obligationDue(owingMember('Oldest', 2), -30, CampaignObligationStatusEnum::Overdue);
    obligationDue(owingMember('Middle', 3), -10, CampaignObligationStatusEnum::Overdue);

    $this->actingAs($this->admin)
        ->get(route('admin.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('contributionOverview.overdue.0.memberName', 'Oldest')
            ->where('contributionOverview.overdue.1.memberName', 'Middle')
            ->where('contributionOverview.statusCounts.overdue', 3)
            ->where('pendingClaimsCount', 0));
});
