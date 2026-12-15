<?php

use App\Models\AdminActivity;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\AdminDashboardService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

test('member stats count profiles by status group', function () {
    MemberProfile::factory()->create();
    MemberProfile::factory()->eligible()->count(2)->sequence(['membership_number' => 1], ['membership_number' => 2])->create();
    MemberProfile::factory()->probationary()->create(['membership_number' => 3]);
    MemberProfile::factory()->overdue()->create(['membership_number' => 4]);

    expect(app(AdminDashboardService::class)->memberStats())->toBe([
        'totalMembers' => 4, 'approved' => 3, 'suspended' => 1, 'pending' => 1, 'probationary' => 1,
        'eligible' => 2, 'overdue' => 1, 'removed' => 0,
    ]);
});

test('membership growth is cumulative over the last six months', function () {
    MemberProfile::factory()->probationary()->create(['membership_number' => 1, 'approved_at' => now()->subMonthsNoOverflow(3)]);
    MemberProfile::factory()->probationary()->create(['membership_number' => 2, 'approved_at' => now()]);

    $growth = app(AdminDashboardService::class)->membershipGrowth();

    expect($growth)->toHaveCount(6)
        ->and(array_column($growth, 'members'))->toBe([0, 0, 1, 1, 1, 2]);
});

test('recent applications and activities are limited and ordered newest first', function () {
    MemberProfile::factory()->count(7)->create();
    $admin = User::factory()->create(['name' => 'Admin One']);
    AdminActivity::factory()->count(8)->create(['admin_id' => $admin->id]);

    $service = app(AdminDashboardService::class);

    expect($service->recentApplications(5))->toHaveCount(5)
        ->and($service->recentActivities(6))->toHaveCount(6)
        ->and($service->recentActivities(1)[0]['adminName'])->toBe('Admin One');
});

test('membership growth leaves out removed members and ends on the current member count', function () {
    MemberProfile::factory()->probationary()->create(['membership_number' => 1, 'approved_at' => now()->subMonthsNoOverflow(4)]);
    MemberProfile::factory()->create([
        'membership_number' => 2,
        'membership_status' => 'removed',
        'approved_at' => now()->subMonthsNoOverflow(4),
        'removed_at' => now()->subMonthsNoOverflow(2),
    ]);
    MemberProfile::factory()->overdue()->create(['membership_number' => 3, 'approved_at' => now()->subMonthsNoOverflow(1)]);

    $service = app(AdminDashboardService::class);

    expect(array_column($service->membershipGrowth(), 'members'))->toBe([0, 2, 2, 1, 2, 2])
        ->and($service->memberStats()['totalMembers'])->toBe(2);
});
