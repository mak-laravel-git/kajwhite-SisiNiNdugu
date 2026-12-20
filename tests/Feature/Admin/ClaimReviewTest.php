<?php

use App\Enums\ClaimStatusEnum;
use App\Enums\RoleEnum;
use App\Models\AdminActivity;
use App\Models\Claim;
use App\Models\ClaimDocument;
use App\Models\FamilyMember;
use App\Models\MemberProfile;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Storage::fake(ClaimDocument::DISK);

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

test('the list is searchable, filterable and paginated', function () {
    Claim::factory()->create(['deceased_name' => 'Zuberi Hamisi']);
    Claim::factory()->status(ClaimStatusEnum::APPROVED)->create(['deceased_name' => 'Other Person']);
    Claim::factory()->count(11)->create();

    $this->actingAs($this->admin)->get(route('admin.claims.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/claims/index')
            ->has('items', 10)
            ->where('pagination.total', 13));

    $this->actingAs($this->admin)->get(route('admin.claims.index', ['search' => 'Zuberi']))
        ->assertInertia(fn (Assert $page) => $page->has('items', 1)->where('items.0.deceasedName', 'Zuberi Hamisi'));

    $this->actingAs($this->admin)->get(route('admin.claims.index', ['status' => 'approved']))
        ->assertInertia(fn (Assert $page) => $page->has('items', 1)->where('items.0.status', 'approved'));
});

test('the detail shows the family record match and eligibility flags', function () {
    $claim = Claim::factory()->create(['deceased_name' => 'Amina Juma', 'relationship' => 'mother']);
    FamilyMember::factory()->create(['member_profile_id' => $claim->member_profile_id, 'relationship' => 'mother', 'name' => 'amina juma']);

    $this->actingAs($this->admin)->get(route('admin.claims.show', $claim))
        ->assertInertia(fn (Assert $page) => $page
            ->where('claim.familyRecordMatch', true)
            ->where('claim.memberEligible', true));

    $unmatched = Claim::factory()->create(['deceased_name' => 'Nobody Known']);

    $this->actingAs($this->admin)->get(route('admin.claims.show', $unmatched))
        ->assertInertia(fn (Assert $page) => $page->where('claim.familyRecordMatch', false));
});

test('approve, reject and request-info move the claim, write events and activity', function (string $action, ClaimStatusEnum $expected, ?string $notes) {
    $claim = Claim::factory()->create();

    $this->actingAs($this->admin)->post(route("admin.claims.{$action}", $claim), ['notes' => $notes])->assertSessionHasNoErrors();

    $claim->refresh();
    expect($claim->status)->toBe($expected)
        ->and($claim->reviewed_by)->toBe($this->admin->id)
        ->and($claim->events()->latest('id')->first()->actor_id)->toBe($this->admin->id)
        ->and(AdminActivity::where('target', 'like', "{$claim->reference}%")->count())->toBe(1);
})->with([
    'approve' => ['approve', ClaimStatusEnum::APPROVED, 'Verified.'],
    'approve without notes' => ['approve', ClaimStatusEnum::APPROVED, null],
    'reject' => ['reject', ClaimStatusEnum::REJECTED, 'Not covered.'],
    'request-info' => ['request-info', ClaimStatusEnum::ADDITIONAL_INFO_REQUIRED, 'Send the burial permit.'],
]);

test('reject and request-info need a note', function (string $action) {
    $claim = Claim::factory()->create();

    $this->actingAs($this->admin)->post(route("admin.claims.{$action}", $claim), ['notes' => ''])->assertSessionHasErrors('notes');

    expect($claim->refresh()->status)->toBe(ClaimStatusEnum::SUBMITTED);
})->with(['reject', 'request-info']);

test('a decided claim cannot be decided again', function () {
    $claim = Claim::factory()->status(ClaimStatusEnum::APPROVED)->create();

    $this->actingAs($this->admin)->post(route('admin.claims.reject', $claim), ['notes' => 'Changed my mind'])->assertRedirect();

    expect($claim->refresh()->status)->toBe(ClaimStatusEnum::APPROVED)->and($claim->events)->toHaveCount(0);
});

test('an admin can file a claim for a member, including for the member themselves', function () {
    $profile = MemberProfile::factory()->probationary()->create(['membership_number' => 77]);

    $this->actingAs($this->admin)->post(route('admin.claims.store'), [
        'memberId' => $profile->id,
        'deceasedName' => $profile->user->name,
        'relationship' => 'self',
        'dateOfDeath' => now()->subDay()->toDateString(),
        'description' => 'Member passed away.',
        'nextOfKinName' => 'Kin Person',
        'nextOfKinContact' => '+255700000001',
    ])->assertSessionHasNoErrors();

    $claim = Claim::firstOrFail();
    expect($claim->member_profile_id)->toBe($profile->id)
        ->and($claim->created_by)->toBe($this->admin->id)
        ->and($claim->documents)->toHaveCount(0)
        ->and(AdminActivity::where('action', 'Created bereavement claim')->exists())->toBeTrue();
});

test('an admin cannot file a claim for an unnumbered applicant', function () {
    $applicant = MemberProfile::factory()->create();

    $this->actingAs($this->admin)->post(route('admin.claims.store'), [
        'memberId' => $applicant->id,
        'deceasedName' => 'Someone',
        'relationship' => 'mother',
        'dateOfDeath' => now()->subDay()->toDateString(),
        'description' => 'x',
        'nextOfKinName' => 'Kin',
        'nextOfKinContact' => '1',
    ])->assertSessionHasErrors('memberId');
});

test('admins download evidence and members hit a 403 on admin urls', function () {
    $claim = Claim::factory()->create();
    Storage::disk(ClaimDocument::DISK)->put('claims/x/file.pdf', 'pdf-bytes');
    $document = ClaimDocument::factory()->create(['claim_id' => $claim->id, 'path' => 'claims/x/file.pdf']);

    $this->actingAs($this->admin)->get(route('admin.claims.documents.show', [$claim, $document]))->assertOk();

    $member = MemberProfile::factory()->eligible()->create();
    $member->user->assignRole(RoleEnum::USER->value);

    $this->actingAs($member->user)->get(route('admin.claims.documents.show', [$claim, $document]))->assertForbidden();
    $this->actingAs($member->user)->get(route('admin.claims.show', $claim))->assertForbidden();
    $this->actingAs($member->user)->post(route('admin.claims.approve', $claim))->assertForbidden();
    $this->actingAs($member->user)->get(route('admin.claims.index'))->assertForbidden();

    expect($claim->refresh()->status)->toBe(ClaimStatusEnum::SUBMITTED);
});

test('a document cannot be fetched through another claim', function () {
    $claim = Claim::factory()->create();
    $other = Claim::factory()->create();
    $document = ClaimDocument::factory()->create(['claim_id' => $other->id]);

    $this->actingAs($this->admin)->get(route('admin.claims.documents.show', [$claim, $document]))->assertNotFound();
});

test('the dashboard lists real open claims, oldest first', function () {
    $old = Claim::factory()->create(['submitted_at' => now()->subDays(9)]);
    Claim::factory()->create(['submitted_at' => now()->subDay()]);
    Claim::factory()->status(ClaimStatusEnum::APPROVED)->create();

    $this->actingAs($this->admin)->get(route('admin.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('pendingClaims', 2)
            ->where('pendingClaims.0.claimReference', $old->reference));
});

test('an admin claim rejects a next of kin contact that is not a phone number', function () {
    $profile = MemberProfile::factory()->eligible()->create();

    $this->actingAs($this->admin)->post(route('admin.claims.store'), [
        'memberId' => $profile->id,
        'deceasedName' => $profile->user->name,
        'relationship' => 'self',
        'dateOfDeath' => now()->subDay()->toDateString(),
        'description' => 'Member passed away.',
        'nextOfKinName' => 'Kin Person',
        'nextOfKinContact' => 'call later',
    ])->assertSessionHasErrors('nextOfKinContact');

    expect(Claim::count())->toBe(0);
});
