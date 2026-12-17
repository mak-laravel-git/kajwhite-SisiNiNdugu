<?php

namespace App\Services;

use App\Enums\ChangeRequestStatusEnum;
use App\Enums\FamilyRelationshipEnum;
use App\Models\AdminActivity;
use App\Models\FamilyMember;
use App\Models\FamilyMemberChange;
use App\Models\MemberProfile;
use App\Models\MembershipChangeRequest;
use App\Models\User;
use App\Notifications\AdminAlertNotification;
use App\Notifications\ChangeRequestReviewedNotification;
use App\Support\AdminNotifier;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class MembershipChangeRequestService
{
    public function __construct(
        private MemberProfileService $profiles,
        private NextOfKinService $nextOfKin,
        private FamilyMemberService $family,
    ) {}

    /**
     * @param  array{
     *     profile?: array<string, string>,
     *     next_of_kin?: array{name: string, relationship: string, contactNumber: string},
     *     family?: array{
     *         add?: list<array{name: string, relationship: string}>,
     *         update?: list<array{id: int|string, name: string, relationship: string}>
     *     }
     * }  $proposed
     */
    public function submit(MemberProfile $profile, User $requester, string $message, array $proposed): MembershipChangeRequest
    {
        if ($requester->canEditMembershipInfo()) {
            throw ValidationException::withMessages([
                'message' => 'You can edit your membership information directly.',
            ]);
        }

        if ($profile->user_id !== $requester->id) {
            abort(403);
        }

        $this->assertHasSections($proposed);
        $this->assertOwnedFamilyIds($profile, $proposed);

        return DB::transaction(function () use ($profile, $requester, $message, $proposed): MembershipChangeRequest {
            $pendingExists = MembershipChangeRequest::query()
                ->where('member_profile_id', $profile->id)
                ->where('status', ChangeRequestStatusEnum::PENDING)
                ->lockForUpdate()
                ->exists();

            if ($pendingExists) {
                throw ValidationException::withMessages([
                    'message' => 'You already have a pending change request. Wait for an administrator to review it.',
                ]);
            }

            $changeRequest = MembershipChangeRequest::create([
                'member_profile_id' => $profile->id,
                'requested_by' => $requester->id,
                'message' => trim($message),
                'proposed' => $proposed,
                'status' => ChangeRequestStatusEnum::PENDING,
            ]);

            AdminNotifier::send(new AdminAlertNotification(
                AdminAlertNotification::CHANGE_REQUEST,
                $requester->name,
                route('admin.change-requests.show', $changeRequest, false),
            ));

            return $changeRequest;
        });
    }

    public function apply(MembershipChangeRequest $changeRequest, User $admin, ?string $response = null): bool
    {
        return (bool) DB::transaction(function () use ($changeRequest, $admin, $response): bool {
            $locked = MembershipChangeRequest::query()
                ->whereKey($changeRequest->getKey())
                ->lockForUpdate()
                ->first();

            if ($locked === null || ! $locked->status->isPending()) {
                return false;
            }

            $profile = MemberProfile::query()
                ->whereKey($locked->member_profile_id)
                ->lockForUpdate()
                ->with(['user', 'familyMembers', 'nextOfKin'])
                ->firstOrFail();

            $proposed = $locked->proposed ?? [];

            if (isset($proposed['profile']) && is_array($proposed['profile'])) {
                $this->profiles->applyAdminUpdate($profile->user, $proposed['profile']);
            }

            if (isset($proposed['next_of_kin']) && is_array($proposed['next_of_kin'])) {
                $this->nextOfKin->save($profile, $proposed['next_of_kin']);
            }

            if (isset($proposed['family']) && is_array($proposed['family'])) {
                $this->applyFamilyChanges($profile, $proposed['family'], [
                    'source' => FamilyMemberChange::SOURCE_CHANGE_REQUEST,
                    'changed_by' => $locked->requested_by,
                    'approved_by' => $admin->id,
                    'membership_change_request_id' => $locked->id,
                ]);
            }

            $locked->update([
                'status' => ChangeRequestStatusEnum::APPLIED,
                'reviewed_by' => $admin->id,
                'admin_response' => $response !== null && $response !== '' ? trim($response) : null,
                'resolved_at' => now(),
            ]);

            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Applied membership change request',
                'target' => $profile->user->name,
            ]);

            $profile->user->notify(new ChangeRequestReviewedNotification(true));

            return true;
        });
    }

    public function decline(MembershipChangeRequest $changeRequest, User $admin, string $notes): bool
    {
        return (bool) DB::transaction(function () use ($changeRequest, $admin, $notes): bool {
            $locked = MembershipChangeRequest::query()
                ->whereKey($changeRequest->getKey())
                ->lockForUpdate()
                ->first();

            if ($locked === null || ! $locked->status->isPending()) {
                return false;
            }

            $locked->loadMissing('memberProfile.user');

            $locked->update([
                'status' => ChangeRequestStatusEnum::DECLINED,
                'reviewed_by' => $admin->id,
                'admin_response' => trim($notes),
                'resolved_at' => now(),
            ]);

            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Declined membership change request',
                'target' => $locked->memberProfile?->user?->name ?? 'Member',
            ]);

            $locked->memberProfile?->user?->notify(new ChangeRequestReviewedNotification(false));

            return true;
        });
    }

    /**
     * @param  array<string, mixed>  $proposed
     */
    private function assertHasSections(array $proposed): void
    {
        $hasProfile = isset($proposed['profile']) && is_array($proposed['profile']) && $proposed['profile'] !== [];
        $hasKin = isset($proposed['next_of_kin']) && is_array($proposed['next_of_kin']) && $proposed['next_of_kin'] !== [];
        $family = $proposed['family'] ?? null;
        $hasFamily = is_array($family) && (
            ! empty($family['add']) || ! empty($family['update'])
        );

        if (! $hasProfile && ! $hasKin && ! $hasFamily) {
            throw ValidationException::withMessages([
                'proposed' => 'Select at least one section and provide the updated information.',
            ]);
        }
    }

    /**
     * @param  array<string, mixed>  $proposed
     */
    private function assertOwnedFamilyIds(MemberProfile $profile, array $proposed): void
    {
        $family = $proposed['family'] ?? null;

        if (! is_array($family)) {
            return;
        }

        $ids = collect($family['update'] ?? [])
            ->pluck('id')
            ->map(fn ($id): int => (int) $id)
            ->unique()
            ->values();

        if ($ids->isEmpty()) {
            return;
        }

        $owned = FamilyMember::query()
            ->active()
            ->where('member_profile_id', $profile->id)
            ->whereIn('id', $ids)
            ->pluck('id')
            ->map(fn ($id): int => (int) $id);

        if ($owned->count() !== $ids->count()) {
            throw ValidationException::withMessages([
                'proposed.family' => 'One or more family members do not belong to your profile.',
            ]);
        }
    }

    /**
     * Removal is not offered: a family record can only be added or changed.
     *
     * @param  array{
     *     add?: list<array{name: string, relationship: string}>,
     *     update?: list<array{id: int|string, name: string, relationship: string}>
     * }  $family
     * @param  array{source: string, changed_by: int|null, approved_by: int, membership_change_request_id: int}  $context
     */
    private function applyFamilyChanges(MemberProfile $profile, array $family, array $context): void
    {
        foreach ($family['update'] ?? [] as $row) {
            $member = FamilyMember::query()
                ->active()
                ->where('member_profile_id', $profile->id)
                ->whereKey((int) $row['id'])
                ->first();

            if ($member === null) {
                continue;
            }

            $this->family->update(
                $member,
                FamilyRelationshipEnum::from($row['relationship']),
                $row['name'],
                $context,
            );
        }

        foreach ($family['add'] ?? [] as $row) {
            $this->family->add(
                $profile,
                FamilyRelationshipEnum::from($row['relationship']),
                $row['name'],
                $context,
            );
        }
    }
}
