<?php

use App\Enums\CampaignObligationStatusEnum;
use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\AdminActivity;
use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use App\Models\User;
use App\Services\MembershipEligibilityService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    $this->service = app(MembershipEligibilityService::class);
    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

test('requiredContributionsComplete is true with no incomplete obligations and false when unpaid', function () {
    $profile = MemberProfile::factory()->probationary()->create();

    expect($this->service->requiredContributionsComplete($profile))->toBeTrue();

    CampaignObligation::factory()->create([
        'member_profile_id' => $profile->id,
        'status' => CampaignObligationStatusEnum::Unpaid,
    ]);

    expect($this->service->requiredContributionsComplete($profile))->toBeFalse();

    CampaignObligation::query()->where('member_profile_id', $profile->id)->update([
        'status' => CampaignObligationStatusEnum::Paid,
    ]);

    expect($this->service->requiredContributionsComplete($profile))->toBeTrue();
});

test('dueForReview orders ended probation first and computes probationComplete', function () {
    $this->travelTo(now()->startOfDay());

    $active = MemberProfile::factory()->probationary()->create([
        'probation_start_date' => now()->subDays(10),
        'probation_end_date' => now()->addDays(80),
        'membership_number' => 1,
    ]);
    $ended = MemberProfile::factory()->probationary()->create([
        'probation_start_date' => now()->subDays(100),
        'probation_end_date' => now()->subDays(5),
        'membership_number' => 2,
    ]);

    $page = $this->service->dueForReview();

    expect($page->total())->toBe(2)
        ->and($page->items()[0]->id)->toBe($ended->id)
        ->and($page->items()[1]->id)->toBe($active->id);

    $endedAttrs = $this->service->reviewAttributes($ended->fresh());
    $activeAttrs = $this->service->reviewAttributes($active->fresh());

    expect($endedAttrs['probationComplete'])->toBeTrue()
        ->and($endedAttrs['daysOverdue'])->toBe(5)
        ->and($endedAttrs['daysRemaining'])->toBeNull()
        ->and($activeAttrs['probationComplete'])->toBeFalse()
        ->and($activeAttrs['daysRemaining'])->toBe(80)
        ->and($activeAttrs['daysOverdue'])->toBeNull();
});

test('markEligible requires ended probation and refuses incomplete contributions', function () {
    $tooEarly = MemberProfile::factory()->probationary()->create([
        'probation_end_date' => now()->addDays(10),
    ]);

    expect(fn () => $this->service->markEligible($tooEarly, $this->admin, true))
        ->toThrow(ValidationException::class);

    $ready = MemberProfile::factory()->probationary()->create([
        'probation_start_date' => now()->subDays(100),
        'probation_end_date' => now()->subDay(),
    ]);

    CampaignObligation::factory()->create([
        'member_profile_id' => $ready->id,
        'status' => CampaignObligationStatusEnum::Submitted,
    ]);

    expect(fn () => $this->service->markEligible($ready, $this->admin, true))
        ->toThrow(ValidationException::class);

    CampaignObligation::query()->where('member_profile_id', $ready->id)->update([
        'status' => CampaignObligationStatusEnum::Paid,
    ]);

    expect($this->service->markEligible($ready, $this->admin, false, 'Noted'))->toBeTrue()
        ->and($ready->refresh()->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($ready->eligibility_status)->toBe(EligibilityStatusEnum::ELIGIBLE)
        ->and(MembershipEvent::count())->toBe(1)
        ->and(AdminActivity::count())->toBe(1)
        ->and($this->service->markEligible($ready, $this->admin, true))->toBeFalse()
        ->and(MembershipEvent::count())->toBe(1);
});

test('remove only allows probationary eligible or overdue and sets reapply wait', function () {
    $pending = MemberProfile::factory()->create();
    expect($this->service->remove($pending, $this->admin, 'x'))->toBeFalse();

    $terminated = MemberProfile::factory()->eligible()->create([
        'membership_status' => MembershipStatusEnum::TERMINATED,
        'eligibility_status' => EligibilityStatusEnum::NOT_ELIGIBLE,
    ]);
    expect($this->service->remove($terminated, $this->admin, 'fraud'))->toBeFalse();

    expect(fn () => $this->service->remove(
        MemberProfile::factory()->probationary()->create(),
        $this->admin,
        '   ',
    ))->toThrow(ValidationException::class);

    $profile = MemberProfile::factory()->eligible()->create();

    expect($this->service->remove($profile, $this->admin, 'Missed contribution'))->toBeTrue();

    $profile->refresh();

    expect($profile->membership_status)->toBe(MembershipStatusEnum::REMOVED)
        ->and($profile->eligibility_status)->toBe(EligibilityStatusEnum::NOT_ELIGIBLE)
        ->and($profile->reapplication_eligible_at->isSameDay(
            $profile->removed_at->copy()->addDays(MemberProfile::reapplicationWaitDays())
        ))->toBeTrue()
        ->and($this->service->remove($profile, $this->admin, 'again'))->toBeFalse()
        ->and(MembershipEvent::where('type', 'removed')->count())->toBe(1);

    $overdue = MemberProfile::factory()->overdue()->create();

    expect($this->service->remove($overdue, $this->admin, 'Still unpaid after deadline'))->toBeTrue()
        ->and($overdue->refresh()->membership_status)->toBe(MembershipStatusEnum::REMOVED)
        ->and($overdue->eligibility_status)->toBe(EligibilityStatusEnum::NOT_ELIGIBLE)
        ->and(MembershipEvent::where('type', 'removed')->count())->toBe(2);
});
