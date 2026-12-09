<?php

use App\Models\MemberProfile;
use App\Models\User;
use App\Services\MemberDirectoryService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

function profileNamed(string $name, string $state = 'Maryland', array $states = []): MemberProfile
{
    return MemberProfile::factory()
        ->create(['state' => $state, 'user_id' => User::factory()->create(['name' => $name])->id]);
}

test('applications list only pending and rejected profiles, filtered by status and search', function () {
    profileNamed('Amina Pending');
    MemberProfile::factory()->rejected()->create(['user_id' => User::factory()->create(['name' => 'Rashid Rejected'])->id]);
    MemberProfile::factory()->eligible()->create(['membership_number' => 1]);

    $service = app(MemberDirectoryService::class);

    expect($service->applications()->total())->toBe(1)
        ->and($service->applications('', 'all')->total())->toBe(2)
        ->and($service->applications('Rashid', 'all')->total())->toBe(1)
        ->and($service->applications('nobody', 'all')->total())->toBe(0);
});

test('members list hides unreviewed applications and orders by membership number', function () {
    profileNamed('Still Pending');
    MemberProfile::factory()->probationary()->create(['membership_number' => 2, 'state' => 'Virginia', 'phone' => '+1 301-555-0000', 'user_id' => User::factory()->create(['name' => 'Beta'])->id]);
    MemberProfile::factory()->eligible()->create(['membership_number' => 1, 'state' => 'Maryland', 'phone' => '+1 301-555-0000', 'user_id' => User::factory()->create(['name' => 'Alpha'])->id]);

    $service = app(MemberDirectoryService::class);

    expect($service->members()->getCollection()->pluck('membership_number')->all())->toBe([1, 2])
        ->and($service->members('', 'probationary')->total())->toBe(1)
        ->and($service->members('', 'all', 'Maryland')->total())->toBe(1)
        ->and($service->members('2')->total())->toBe(1)
        ->and($service->members('', 'pending_approval')->total())->toBe(1)
        ->and($service->stateOptions()->all())->toContain('Maryland', 'Virginia');
});
