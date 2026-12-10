<?php

namespace App\Services;

use App\Enums\FamilyRelationshipEnum;
use App\Models\FamilyMember;
use App\Models\MemberProfile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class FamilyMemberService
{
    /** Most relatives allowed per relationship, matching the registration form. */
    public const MAX_PER_RELATIONSHIP = 30;

    /**
     * Relationships a person can only have one of.
     *
     * @var list<FamilyRelationshipEnum>
     */
    private const SINGLE = [
        FamilyRelationshipEnum::SPOUSE,
        FamilyRelationshipEnum::FATHER,
        FamilyRelationshipEnum::MOTHER,
    ];

    /**
     * Add a covered family member to a member's profile.
     *
     * @throws ValidationException
     */
    public function add(MemberProfile $profile, FamilyRelationshipEnum $relationship, string $name): FamilyMember
    {
        return DB::transaction(function () use ($profile, $relationship, $name): FamilyMember {
            $this->lock($profile);
            $this->assertAllowed($profile, $relationship, $name);

            return $profile->familyMembers()->create([
                'relationship' => $relationship,
                'name' => trim($name),
            ]);
        });
    }

    /**
     * Change the name and/or relationship of an existing family member.
     *
     * @throws ValidationException
     */
    public function update(FamilyMember $member, FamilyRelationshipEnum $relationship, string $name): FamilyMember
    {
        return DB::transaction(function () use ($member, $relationship, $name): FamilyMember {
            $profile = $this->lock($member->memberProfile);
            $this->assertAllowed($profile, $relationship, $name, $member);

            $member->update(['relationship' => $relationship, 'name' => trim($name)]);

            return $member;
        });
    }

    public function remove(FamilyMember $member): void
    {
        $member->delete();
    }

    /**
     * Serialise the profile's family into the shape the UI consumes.
     *
     * @return list<array{id: string, name: string, relationship: string}>
     */
    public function forProfile(?MemberProfile $profile): array
    {
        if ($profile === null) {
            return [];
        }

        return $profile->familyMembers()
            ->orderBy('id')
            ->get()
            ->map(fn (FamilyMember $member): array => [
                'id' => (string) $member->id,
                'name' => $member->name,
                'relationship' => $member->relationship->value,
            ])
            ->all();
    }

    /**
     * Serialise writes per profile so two concurrent requests cannot both
     * take the single spouse/father/mother slot.
     */
    private function lock(MemberProfile $profile): MemberProfile
    {
        return MemberProfile::query()->whereKey($profile->getKey())->lockForUpdate()->firstOrFail();
    }

    /**
     * @throws ValidationException
     */
    private function assertAllowed(MemberProfile $profile, FamilyRelationshipEnum $relationship, string $name, ?FamilyMember $ignore = null): void
    {
        $same = $profile->familyMembers()
            ->where('relationship', $relationship->value)
            ->when($ignore, fn ($query) => $query->whereKeyNot($ignore->getKey()));

        if (in_array($relationship, self::SINGLE, true) && $same->exists()) {
            $this->fail("You already have a {$relationship->value} on file. Edit or remove it instead.");
        }

        if ($same->count() >= self::MAX_PER_RELATIONSHIP) {
            $this->fail('You have reached the maximum for this relationship.');
        }

        $duplicate = (clone $same)->get()->contains(
            fn (FamilyMember $existing): bool => mb_strtolower($existing->name) === mb_strtolower(trim($name))
        );

        if ($duplicate) {
            $this->fail('This family member is already on your list.');
        }
    }

    /**
     * @throws ValidationException
     */
    private function fail(string $message): never
    {
        throw ValidationException::withMessages(['relationship' => $message]);
    }
}
