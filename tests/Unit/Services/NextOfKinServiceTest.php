<?php

use App\Models\MemberProfile;
use App\Models\NextOfKin;
use App\Services\NextOfKinService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

beforeEach(function () {
    $this->service = new NextOfKinService;
    $this->profile = MemberProfile::factory()->create();
});

test('forProfile returns empty strings without a profile or record', function () {
    $empty = ['name' => '', 'relationship' => '', 'contactNumber' => ''];

    expect($this->service->forProfile(null))->toBe($empty)
        ->and($this->service->forProfile($this->profile))->toBe($empty);
});

test('save creates then updates the same single record', function () {
    $this->service->save($this->profile, ['name' => ' Amani ', 'relationship' => 'Child', 'contactNumber' => ' 123 ']);
    $this->service->save($this->profile, ['name' => 'Amani K', 'relationship' => 'Brother', 'contactNumber' => '456']);

    expect(NextOfKin::count())->toBe(1)
        ->and($this->service->forProfile($this->profile->fresh()))->toBe([
            'name' => 'Amani K',
            'relationship' => 'Brother',
            'contactNumber' => '456',
        ]);
});
