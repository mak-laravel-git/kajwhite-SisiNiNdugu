<?php

namespace App\Services;

use App\Enums\FamilyRelationshipEnum;
use App\Models\FamilyMember;
use App\Models\FamilyMemberChange;
use App\Models\MemberProfile;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Family records are permanent: rows are never deleted, and every addition,
 * change and status switch is written to family_member_changes.
 *
 * @phpstan-type Context array{source?: string, changed_by?: int|null, approved_by?: int|null, membership_change_request_id?: int|null, reason?: string|null}
 */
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
     * @param  Context  $context
     *
     * @throws ValidationException
     */
    public function add(MemberProfile $profile, FamilyRelationshipEnum $relationship, string $name, array $context = []): FamilyMember
    {
        return DB::transaction(function () use ($profile, $relationship, $name, $context): FamilyMember {
            $this->lock($profile);
            $this->assertAllowed($profile, $relationship, $name);

            return $this->create($profile, $relationship, $name, $context);
        });
    }

    /**
     * Change the name and/or relationship of an existing family member.
     *
     * @param  Context  $context
     *
     * @throws ValidationException
     */
    public function update(FamilyMember $member, FamilyRelationshipEnum $relationship, string $name, array $context = []): FamilyMember
    {
        return DB::transaction(function () use ($member, $relationship, $name, $context): FamilyMember {
            $profile = $this->lock($member->memberProfile);
            $this->assertAllowed($profile, $relationship, $name, $member);

            return $this->change($member, $relationship, $name, $context);
        });
    }

    /** Mark a record as no longer covered, keeping it and its history. */
    public function deactivate(FamilyMember $member, User $admin, string $reason): void
    {
        DB::transaction(function () use ($member, $admin, $reason): void {
            $this->lock($member->memberProfile);

            if ($member->refresh()->inactive_at !== null) {
                return;
            }

            $member->update(['inactive_at' => now(), 'inactive_reason' => $reason, 'inactivated_by' => $admin->id]);
            $this->record($member, FamilyMemberChange::ACTION_DEACTIVATED, $this->adminContext($admin, $reason));
        });
    }

    /**
     * @throws ValidationException
     */
    public function reactivate(FamilyMember $member, User $admin, string $reason): void
    {
        DB::transaction(function () use ($member, $admin, $reason): void {
            $profile = $this->lock($member->memberProfile);

            if ($member->refresh()->inactive_at === null) {
                return;
            }

            $this->assertAllowed($profile, $member->relationship, $member->name, $member);
            $member->update(['inactive_at' => null, 'inactive_reason' => null, 'inactivated_by' => null]);
            $this->record($member, FamilyMemberChange::ACTION_REACTIVATED, $this->adminContext($admin, $reason));
        });
    }

    /**
     * Bring the family in line with an application form without removing
     * anything: a different spouse, father or mother is a recorded change,
     * other new names are additions.
     *
     * @param  list<array{relationship: FamilyRelationshipEnum, name: string}>  $rows
     * @param  Context  $context
     */
    public function sync(MemberProfile $profile, array $rows, array $context): void
    {
        DB::transaction(function () use ($profile, $rows, $context): void {
            $existing = $profile->familyMembers()->active()->orderBy('id')->get();

            foreach ($rows as ['relationship' => $relationship, 'name' => $name]) {
                $single = in_array($relationship, self::SINGLE, true);

                $key = $existing->search(
                    fn (FamilyMember $member): bool => $member->relationship === $relationship
                        && ($single || mb_strtolower($member->name) === mb_strtolower(trim($name)))
                );

                if ($key === false) {
                    $this->create($profile, $relationship, $name, $context);

                    continue;
                }

                /** @var FamilyMember $member */
                $member = $existing->pull($key);

                if ($single && mb_strtolower($member->name) !== mb_strtolower(trim($name))) {
                    $this->change($member, $relationship, $name, $context);
                }
            }
        });
    }

    /**
     * The active family, in the shape the UI consumes.
     *
     * @return list<array{id: string, name: string, relationship: string}>
     */
    public function forProfile(?MemberProfile $profile): array
    {
        if ($profile === null) {
            return [];
        }

        return $profile->familyMembers()
            ->active()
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
     * Every record, inactive ones included, for administrators.
     *
     * @return list<array{id: string, name: string, relationship: string, inactiveAt: string|null, inactiveReason: string|null}>
     */
    public function records(MemberProfile $profile): array
    {
        return $profile->familyMembers()
            ->orderBy('id')
            ->get()
            ->map(fn (FamilyMember $member): array => [
                'id' => (string) $member->id,
                'name' => $member->name,
                'relationship' => $member->relationship->value,
                'inactiveAt' => $member->inactive_at?->toIso8601String(),
                'inactiveReason' => $member->inactive_reason,
            ])
            ->all();
    }

    /**
     * The complete change history, newest first.
     *
     * @return list<array<string, string|null>>
     */
    public function history(MemberProfile $profile): array
    {
        return FamilyMemberChange::query()
            ->where('member_profile_id', $profile->id)
            ->with(['changedBy', 'approvedBy'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get()
            ->map(fn (FamilyMemberChange $change): array => $this->present($change))
            ->all();
    }

    /**
     * @return array<string, string|null>
     */
    public function present(FamilyMemberChange $change): array
    {
        return [
            'id' => (string) $change->id,
            'action' => $change->action,
            'source' => $change->source,
            'oldName' => $change->old_name,
            'oldRelationship' => $change->old_relationship?->value,
            'newName' => $change->new_name,
            'newRelationship' => $change->new_relationship->value,
            'changedBy' => $change->changedBy?->name,
            'approvedBy' => $change->approvedBy?->name,
            'reason' => $change->reason,
            'changedAt' => $change->created_at?->toIso8601String(),
        ];
    }

    /**
     * @param  Context  $context
     */
    private function create(MemberProfile $profile, FamilyRelationshipEnum $relationship, string $name, array $context): FamilyMember
    {
        $member = $profile->familyMembers()->create([
            'relationship' => $relationship,
            'name' => trim($name),
        ]);

        $this->record($member, FamilyMemberChange::ACTION_ADDED, $context);

        return $member;
    }

    /**
     * @param  Context  $context
     */
    private function change(FamilyMember $member, FamilyRelationshipEnum $relationship, string $name, array $context): FamilyMember
    {
        $old = ['old_name' => $member->name, 'old_relationship' => $member->relationship->value];

        $member->fill(['relationship' => $relationship, 'name' => trim($name)]);

        if ($member->isDirty()) {
            $member->save();
            $this->record($member, FamilyMemberChange::ACTION_UPDATED, [...$context, ...$old]);
        }

        return $member;
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function record(FamilyMember $member, string $action, array $attributes): void
    {
        FamilyMemberChange::create([
            'source' => FamilyMemberChange::SOURCE_MEMBER,
            ...$attributes,
            'family_member_id' => $member->id,
            'member_profile_id' => $member->member_profile_id,
            'action' => $action,
            'new_name' => $member->name,
            'new_relationship' => $member->relationship,
        ]);
    }

    /**
     * @return Context
     */
    private function adminContext(User $admin, string $reason): array
    {
        return ['source' => FamilyMemberChange::SOURCE_ADMIN, 'changed_by' => $admin->id, 'reason' => $reason];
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
            ->active()
            ->where('relationship', $relationship->value)
            ->when($ignore, fn ($query) => $query->whereKeyNot($ignore->getKey()));

        if (in_array($relationship, self::SINGLE, true) && $same->exists()) {
            $this->fail("You already have a {$relationship->value} on file. Edit that record instead.");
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
