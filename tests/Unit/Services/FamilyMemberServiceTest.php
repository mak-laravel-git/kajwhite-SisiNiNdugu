<?php

use App\Enums\FamilyRelationshipEnum;
use App\Models\FamilyMember;
use App\Models\MemberProfile;
use App\Services\FamilyMemberService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

beforeEach(function () {
    $this->service = new FamilyMemberService;
    $this->profile = MemberProfile::factory()->create();
});

test('add trims the name and stores the relationship', function () {
    $member = $this->service->add($this->profile, FamilyRelationshipEnum::CHILD, '  Amani ');

    expect($member->name)->toBe('Amani')
        ->and($member->relationship)->toBe(FamilyRelationshipEnum::CHILD)
        ->and($member->member_profile_id)->toBe($this->profile->id);
});

test('a second spouse is rejected but editing the existing one is fine', function () {
    $spouse = $this->service->add($this->profile, FamilyRelationshipEnum::SPOUSE, 'Asha');

    expect(fn () => $this->service->add($this->profile, FamilyRelationshipEnum::SPOUSE, 'Mary'))
        ->toThrow(ValidationException::class);

    $this->service->update($spouse, FamilyRelationshipEnum::SPOUSE, 'Asha M.');

    expect($spouse->refresh()->name)->toBe('Asha M.');
});

test('changing a relationship into a taken single slot is rejected', function () {
    $this->service->add($this->profile, FamilyRelationshipEnum::FATHER, 'Baba');
    $other = $this->service->add($this->profile, FamilyRelationshipEnum::BROTHER, 'Juma');

    expect(fn () => $this->service->update($other, FamilyRelationshipEnum::FATHER, 'Juma'))
        ->toThrow(ValidationException::class);
});

test('duplicate names are rejected case-insensitively per relationship only', function () {
    $this->service->add($this->profile, FamilyRelationshipEnum::BROTHER, 'Juma');

    expect(fn () => $this->service->add($this->profile, FamilyRelationshipEnum::BROTHER, ' juma '))
        ->toThrow(ValidationException::class);

    $this->service->add($this->profile, FamilyRelationshipEnum::CHILD, 'Juma');

    expect($this->profile->familyMembers()->count())->toBe(2);
});

test('the per-relationship maximum is enforced', function () {
    FamilyMember::factory()->count(FamilyMemberService::MAX_PER_RELATIONSHIP)->sequence(fn ($sequence) => ['name' => "Child {$sequence->index}"])->create([
        'member_profile_id' => $this->profile->id,
        'relationship' => FamilyRelationshipEnum::CHILD,
    ]);

    expect(fn () => $this->service->add($this->profile, FamilyRelationshipEnum::CHILD, 'One too many'))
        ->toThrow(ValidationException::class);
});

test('forProfile lists rows in creation order and handles a missing profile', function () {
    $this->service->add($this->profile, FamilyRelationshipEnum::MOTHER, 'Mama');
    $this->service->add($this->profile, FamilyRelationshipEnum::SISTER, 'Dada');

    expect(array_column($this->service->forProfile($this->profile), 'name'))->toBe(['Mama', 'Dada'])
        ->and($this->service->forProfile(null))->toBe([]);
});

test('remove deletes the row', function () {
    $member = $this->service->add($this->profile, FamilyRelationshipEnum::SISTER, 'Dada');

    $this->service->remove($member);

    expect(FamilyMember::count())->toBe(0);
});
