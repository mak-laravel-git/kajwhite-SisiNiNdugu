<?php

use App\Enums\FamilyRelationshipEnum;
use App\Enums\RoleEnum;
use App\Models\Claim;
use App\Models\FamilyMember;
use App\Models\FamilyMemberChange;
use App\Models\MemberProfile;
use App\Models\MembershipChangeRequest;
use App\Models\User;
use App\Services\FamilyMemberService;
use App\Services\MemberRegistrationService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);

    $this->profile = MemberProfile::factory()->eligible()->create();
    $this->profile->user->assignRole(RoleEnum::USER->value);
    $this->member = $this->profile->user;
    $this->family = app(FamilyMemberService::class);
});

function changeRequestFor(MemberProfile $profile, array $family): MembershipChangeRequest
{
    return MembershipChangeRequest::factory()->forProfile($profile)->create(['proposed' => ['family' => $family]]);
}

test('an approved change keeps the old and new values, who asked, who approved and when', function () {
    $father = $this->family->add($this->profile, FamilyRelationshipEnum::FATHER, 'Juma Senior');
    $request = changeRequestFor($this->profile, [
        'update' => [['id' => $father->id, 'name' => 'Babu Hamisi', 'relationship' => 'father']],
        'add' => [['name' => 'Neema', 'relationship' => 'child']],
    ]);

    $this->travelTo('2027-02-01 09:30');
    $this->actingAs($this->admin)->post(route('admin.change-requests.apply', $request))->assertSessionHasNoErrors();

    $change = FamilyMemberChange::where('action', 'updated')->sole();

    expect($change->old_name)->toBe('Juma Senior')
        ->and($change->new_name)->toBe('Babu Hamisi')
        ->and($change->changed_by)->toBe($request->requested_by)
        ->and($change->approved_by)->toBe($this->admin->id)
        ->and($change->membership_change_request_id)->toBe($request->id)
        ->and($change->created_at->toDateTimeString())->toBe('2027-02-01 09:30:00')
        ->and(FamilyMemberChange::where('new_name', 'Neema')->sole()->source)->toBe('change_request');

    $this->actingAs($this->admin)->get(route('admin.members.show', $this->profile))
        ->assertInertia(fn (Assert $page) => $page
            ->has('familyRecords', 2)
            ->has('familyHistory', 3)
            ->where('familyHistory.0.changedBy', $this->member->name));
});

test('a member cannot ask for a family member to be removed', function () {
    $child = $this->family->add($this->profile, FamilyRelationshipEnum::CHILD, 'Neema');

    $this->actingAs($this->member)
        ->post(route('member.change-requests.store'), [
            'message' => 'Remove this please',
            'proposed' => ['family' => ['remove' => [$child->id]]],
        ])
        ->assertSessionHasErrors('proposed.family.remove');

    // A request filed before the rule changed leaves the record alone.
    $old = changeRequestFor($this->profile, ['remove' => [$child->id], 'add' => [['name' => 'Ali', 'relationship' => 'child']]]);
    $this->actingAs($this->admin)->post(route('admin.change-requests.apply', $old));

    expect($child->fresh()->inactive_at)->toBeNull()
        ->and($this->profile->familyMembers()->count())->toBe(2);
});

test('submitting an application again never removes family and records a changed parent', function () {
    $registration = app(MemberRegistrationService::class);
    $registration->replaceHousehold($this->profile, ['father' => 'Juma', 'children' => ['Neema', 'Ali']]);
    $registration->replaceHousehold($this->profile, ['father' => 'Hamisi', 'children' => ['Ali', 'Zuri']], FamilyMemberChange::SOURCE_REAPPLICATION);

    expect($this->profile->familyMembers()->orderBy('id')->pluck('name')->all())->toBe(['Hamisi', 'Neema', 'Ali', 'Zuri'])
        ->and(FamilyMemberChange::where('action', 'updated')->sole()->old_name)->toBe('Juma')
        ->and(FamilyMemberChange::where('source', 'reapplication')->count())->toBe(2);
});

test('only an admin can mark a record inactive, with a reason, and it is kept', function () {
    $spouse = $this->family->add($this->profile, FamilyRelationshipEnum::SPOUSE, 'Asha');
    $url = route('admin.members.family.deactivate', [$this->profile, $spouse]);

    $this->actingAs($this->member)->post($url, ['reason' => 'x'])->assertForbidden();
    $this->actingAs($this->admin)->post($url, ['reason' => ''])->assertSessionHasErrors('reason');
    $this->actingAs($this->admin)->post($url, ['reason' => 'Divorced'])->assertSessionHasNoErrors();

    expect($spouse->fresh()->inactive_at)->not->toBeNull()
        ->and(FamilyMemberChange::where('action', 'deactivated')->sole()->reason)->toBe('Divorced');

    $this->actingAs($this->member)->get(route('member.family'))
        ->assertInertia(fn (Assert $page) => $page->has('family', 0));

    $other = MemberProfile::factory()->create();
    $this->actingAs($this->admin)
        ->post(route('admin.members.family.reactivate', [$other, $spouse]), ['reason' => 'x'])
        ->assertNotFound();

    $this->actingAs($this->admin)
        ->post(route('admin.members.family.reactivate', [$this->profile, $spouse]), ['reason' => 'Entered by mistake'])
        ->assertSessionHasNoErrors();

    expect($spouse->fresh()->inactive_at)->toBeNull();
});

test('a claim warns the admin when the named relative was changed after registration', function () {
    app(MemberRegistrationService::class)->replaceHousehold($this->profile, ['father' => 'Juma', 'mother' => 'Amina']);
    $father = $this->profile->familyMembers()->where('relationship', 'father')->sole();
    $this->family->update($father, FamilyRelationshipEnum::FATHER, 'Babu Hamisi');

    $claimFor = fn (string $name, string $relationship) => Claim::factory()->create([
        'member_profile_id' => $this->profile->id,
        'deceased_name' => $name,
        'relationship' => $relationship,
    ]);

    $this->actingAs($this->admin)->get(route('admin.claims.show', $claimFor('babu hamisi', 'father')))
        ->assertInertia(fn (Assert $page) => $page
            ->where('claim.familyRecordMatch', true)
            ->has('claim.familyChanges', 1)
            ->where('claim.familyChanges.0.oldName', 'Juma'));

    // The earlier name still leads to the change.
    $this->actingAs($this->admin)->get(route('admin.claims.show', $claimFor('Juma', 'father')))
        ->assertInertia(fn (Assert $page) => $page->has('claim.familyChanges', 1));

    $this->actingAs($this->admin)->get(route('admin.claims.show', $claimFor('Amina', 'mother')))
        ->assertInertia(fn (Assert $page) => $page->has('claim.familyChanges', 0));
});

test('existing records get a first history entry, and earlier edits are flagged', function () {
    $this->profile->forceFill(['created_at' => '2026-01-01'])->save();
    FamilyMember::factory()->create(['member_profile_id' => $this->profile->id, 'created_at' => '2026-01-01', 'updated_at' => '2026-03-01']);
    FamilyMember::factory()->create(['member_profile_id' => $this->profile->id, 'created_at' => '2026-05-01', 'updated_at' => '2026-05-01']);

    $migration = require database_path('migrations/2026_12_17_095835_backfill_family_member_changes.php');
    $migration->up();
    $migration->up();

    expect(FamilyMemberChange::orderBy('id')->get()->map(fn ($change) => "{$change->action}:{$change->source}")->all())
        ->toBe(['added:registration', 'updated:backfill', 'added:backfill']);
});
