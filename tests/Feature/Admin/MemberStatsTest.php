<?php

use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\JoiningFeeObligation;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\AdminDashboardService;
use App\Services\MembershipApprovalService;
use App\Services\MembershipEligibilityService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Notification::fake();

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
    $this->stats = fn (): array => app(AdminDashboardService::class)->memberStats();
});

test('approval raises the total, and probation ending makes the member fully active by itself', function () {
    MemberProfile::factory()->eligible()->create(['membership_number' => 1]);
    $applicant = MemberProfile::factory()->create();
    $applicant->user->assignRole(RoleEnum::USER->value);
    $fee = JoiningFeeObligation::factory()->create(['member_profile_id' => $applicant->id, 'status' => JoiningFeeStatusEnum::VERIFIED]);
    $fee->submissions()->create([
        'amount_cents' => $fee->amount_cents,
        'paid_at' => now()->subDay(),
        'reference' => 'ZL',
        'proof_path' => '',
        'original_name' => '',
        'status' => 'submitted',
        'submitted_at' => now(),
    ]);

    expect(($this->stats)())->toMatchArray(['totalMembers' => 1, 'eligible' => 1, 'probationary' => 0, 'pending' => 1]);

    app(MembershipApprovalService::class)->approve($applicant, $this->admin);

    expect(($this->stats)())->toMatchArray(['totalMembers' => 2, 'eligible' => 1, 'probationary' => 1, 'pending' => 0]);

    $applicant->refresh()->update(['probation_end_date' => now()->subDay()]);
    $this->artisan('members:review-eligibility')->assertSuccessful();

    expect(($this->stats)())->toMatchArray(['totalMembers' => 2, 'eligible' => 2, 'probationary' => 0]);
});

test('suspending leaves the total but drops the member from fully active', function () {
    $member = MemberProfile::factory()->eligible()->create(['membership_number' => 1]);

    $member->update(['membership_status' => MembershipStatusEnum::SUSPENDED]);

    expect(($this->stats)())->toMatchArray(['totalMembers' => 1, 'eligible' => 0, 'overdue' => 1, 'suspended' => 1]);
});

test('removed and terminated members leave the total', function () {
    $removed = MemberProfile::factory()->eligible()->create(['membership_number' => 1]);
    $terminated = MemberProfile::factory()->eligible()->create(['membership_number' => 2]);
    MemberProfile::factory()->eligible()->create(['membership_number' => 3]);

    expect(($this->stats)()['totalMembers'])->toBe(3);

    app(MembershipEligibilityService::class)->remove($removed, $this->admin, 'Test');
    app(MembershipEligibilityService::class)->terminate($terminated, $this->admin, 'Test');

    expect(($this->stats)())->toMatchArray(['totalMembers' => 1, 'eligible' => 1, 'removed' => 1]);
});

test('the eligibility review runs every day and the dashboard exposes both counts', function () {
    $commands = collect(app(Schedule::class)->events())->map(fn ($event) => $event->command)->implode("\n");

    expect($commands)->toContain('members:review-eligibility');

    $this->actingAs($this->admin)->get(route('admin.dashboard'))
        ->assertInertia(fn (Assert $page) => $page->has('memberStats.totalMembers')->has('memberStats.eligible'));
});
