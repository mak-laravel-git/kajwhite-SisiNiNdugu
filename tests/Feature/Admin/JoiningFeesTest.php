<?php

use App\Enums\JoiningFeeStatusEnum;
use App\Enums\RoleEnum;
use App\Models\JoiningFeeObligation;
use App\Models\JoiningFeeSubmission;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\JoiningFeeService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Storage::fake(JoiningFeeSubmission::DISK);

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

function joiningFeesProfile(string $name = 'Applicant Member'): MemberProfile
{
    $user = User::factory()->create(['name' => $name]);
    $user->assignRole(RoleEnum::USER->value);

    return MemberProfile::factory()->create(['user_id' => $user->id]);
}

function submitFee(MemberProfile $profile, string $reference = 'ZELLE-ADMIN-001'): JoiningFeeObligation
{
    unpaidJoiningFee($profile);

    return app(JoiningFeeService::class)->submit(
        $profile,
        $reference,
        now()->subDay()->toDateString(),
        UploadedFile::fake()->create('proof.pdf', 100, 'application/pdf'),
    );
}

test('the joining fees index lists database obligations with filters', function () {
    $submitted = joiningFeesProfile('Fee Submitted');
    $verified = joiningFeesProfile('Fee Verified');
    $unpaid = joiningFeesProfile('Fee Unpaid');

    submitFee($submitted, 'ZELLE-SUBMITTED');
    verifiedJoiningFee($verified);
    unpaidJoiningFee($unpaid);

    $this->actingAs($this->admin)
        ->get(route('admin.joining-fees.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/joining-fees/index')
            ->has('items', 3)
            ->where('pendingCount', 1)
            ->where('filters.status', 'all'));

    $this->actingAs($this->admin)
        ->get(route('admin.joining-fees.index', ['status' => 'submitted']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('items', 1)
            ->where('items.0.memberName', 'Fee Submitted')
            ->where('items.0.status', JoiningFeeStatusEnum::SUBMITTED->value)
            ->where('items.0.paymentReference', 'ZELLE-SUBMITTED'));

    $this->actingAs($this->admin)
        ->get(route('admin.joining-fees.index', ['status' => 'verified', 'search' => 'Verified']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('items', 1)
            ->where('items.0.memberName', 'Fee Verified')
            ->where('items.0.status', JoiningFeeStatusEnum::VERIFIED->value));
});

test('the joining fee show page includes member and submission details', function () {
    $profile = joiningFeesProfile('Patrick Vasquez');
    $obligation = submitFee($profile, 'ZELLE-SHOW');

    $this->actingAs($this->admin)
        ->get(route('admin.joining-fees.show', $obligation))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/joining-fees/show')
            ->where('joiningFee.id', (string) $obligation->id)
            ->where('joiningFee.status', JoiningFeeStatusEnum::SUBMITTED->value)
            ->where('joiningFee.member.fullName', 'Patrick Vasquez')
            ->where('joiningFee.member.id', (string) $profile->id)
            ->where('joiningFee.submission.reference', 'ZELLE-SHOW')
            ->where('joiningFee.amountCents', 1000));
});

test('an admin can verify and reject joining fees from the joining fees routes', function () {
    $toVerify = joiningFeesProfile('Verify Me');
    $toReject = joiningFeesProfile('Reject Me');
    $verifiedObligation = submitFee($toVerify, 'ZELLE-VERIFY');
    $rejectedObligation = submitFee($toReject, 'ZELLE-REJECT');

    $this->actingAs($this->admin)
        ->post(route('admin.joining-fees.verify', $verifiedObligation))
        ->assertRedirect(route('admin.joining-fees.show', $verifiedObligation));

    $this->actingAs($this->admin)
        ->post(route('admin.joining-fees.reject', $rejectedObligation), [
            'reason' => 'Reference could not be confirmed.',
        ])
        ->assertRedirect(route('admin.joining-fees.show', $rejectedObligation));

    expect($verifiedObligation->refresh()->status)->toBe(JoiningFeeStatusEnum::VERIFIED)
        ->and($rejectedObligation->refresh()->status)->toBe(JoiningFeeStatusEnum::REJECTED)
        ->and($rejectedObligation->rejection_reason)->toBe('Reference could not be confirmed.');
});

test('reject requires a reason', function () {
    $profile = joiningFeesProfile();
    $obligation = submitFee($profile);

    $this->actingAs($this->admin)
        ->post(route('admin.joining-fees.reject', $obligation), ['reason' => ''])
        ->assertSessionHasErrors('reason');

    expect($obligation->refresh()->status)->toBe(JoiningFeeStatusEnum::SUBMITTED);
});

test('an admin can download proof from the joining fees route', function () {
    $profile = joiningFeesProfile();
    $obligation = submitFee($profile, 'ZELLE-PROOF');
    $submission = $obligation->latestActiveSubmission();

    $response = $this->actingAs($this->admin)
        ->get(route('admin.joining-fees.proof', [$obligation, $submission]));

    $response->assertOk();
    expect($response->headers->get('content-disposition'))->toContain('proof.pdf');
});

test('proof download returns 404 for a mismatched submission', function () {
    $profile = joiningFeesProfile();
    $obligation = submitFee($profile);
    $other = joiningFeesProfile('Other Member');
    $otherObligation = submitFee($other, 'ZELLE-OTHER');
    $otherSubmission = $otherObligation->latestActiveSubmission();

    $this->actingAs($this->admin)
        ->get(route('admin.joining-fees.proof', [$obligation, $otherSubmission]))
        ->assertNotFound();
});

test('guests are redirected and members are forbidden from joining fee admin pages', function () {
    $profile = joiningFeesProfile();
    $obligation = submitFee($profile);

    $this->get(route('admin.joining-fees.index'))->assertRedirect(route('login'));
    $this->actingAs($profile->user)->get(route('admin.joining-fees.index'))->assertForbidden();
    $this->actingAs($profile->user)->get(route('admin.joining-fees.show', $obligation))->assertForbidden();
});
