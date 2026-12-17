<?php

namespace App\Services;

use App\Enums\EligibilityStatusEnum;
use App\Enums\FamilyRelationshipEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\AdminActivity;
use App\Models\FamilyMemberChange;
use App\Models\MemberImportBatch;
use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use App\Models\MembershipPeriod;
use App\Models\User;
use App\Notifications\AdminAlertNotification;
use App\Notifications\MemberAccountCreatedNotification;
use App\Notifications\MembershipStatusNotification;
use App\Support\AdminNotifier;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;

class MemberRegistrationService
{
    /**
     * Create a membership applicant: the account with the `user` role, its
     * member profile (pending approval, no membership number yet), next of
     * kin and the covered family members, all in one transaction.
     *
     * @param  array<string, mixed>  $data  validated registration input
     */
    public function register(array $data): User
    {
        return DB::transaction(function () use ($data): User {
            $user = $this->createMemberAccount($data);
            $user->notify(new MembershipStatusNotification(MembershipStatusNotification::APPLICATION_RECEIVED));
            AdminNotifier::send(new AdminAlertNotification(
                AdminAlertNotification::APPLICATION,
                $user->name,
                route('admin.applications.show', $user->memberProfile()->firstOrFail(), false),
            ));

            return $user;
        });
    }

    /**
     * Admin-created account: system temporary password and activation email
     * with a password-reset link. Password is never returned. A new person is
     * a pending applicant; an existing SNN member (from before this system) is
     * added approved and eligible, with no joining fee or probation.
     *
     * @param  array<string, mixed>  $data  validated admin create input
     */
    public function createByAdmin(array $data, ?User $admin = null): User
    {
        $temporaryPassword = Str::password();
        $existing = (bool) ($data['existing_member'] ?? false);

        $user = DB::transaction(function () use ($data, $temporaryPassword, $existing, $admin): User {
            $user = $this->createMemberAccount([
                ...$data,
                'password' => $temporaryPassword,
            ]);

            if ($existing) {
                $this->admitExistingMember($user, $data, $admin);
            }

            return $user;
        });

        $token = Password::broker()->createToken($user);
        $activationUrl = url(route('password.reset', [
            'token' => $token,
            'email' => $user->getEmailForPasswordReset(),
        ], false));

        $user->notify(new MemberAccountCreatedNotification($temporaryPassword, $activationUrl, $existing));

        return $user;
    }

    /**
     * Spreadsheet import: an existing member (approved, eligible, joining fee
     * exempt, number kept) with a random password nobody sees. No email is sent;
     * the account is activated later from the import batch.
     *
     * @param  array<string, mixed>  $data  normalised import row
     */
    public function createImportedMember(array $data, MemberImportBatch $batch, ?User $admin = null): User
    {
        return DB::transaction(function () use ($data, $batch, $admin): User {
            $user = $this->createMemberAccount([...$data, 'password' => Str::password()]);

            $this->admitExistingMember($user, $data, $admin, logActivity: false);

            $user->memberProfile()->firstOrFail()->update([
                'historical_contribution_cents' => $data['historical_contribution_cents'] ?? null,
                'import_batch_id' => $batch->id,
            ]);

            return $user;
        });
    }

    /**
     * Persist user, role, pending profile, next of kin, and family rows.
     *
     * @param  array<string, mixed>  $data
     */
    private function createMemberAccount(array $data): User
    {
        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
        ]);

        Role::findOrCreate(RoleEnum::USER->value, RoleEnum::USER->guard());
        $user->assignRole(RoleEnum::USER->value);

        $profile = MemberProfile::create([
            'user_id' => $user->id,
            'phone' => $data['phone'] ?? null,
            'country' => $data['country'] ?? 'USA',
            'state' => $data['state'] ?? null,
            'city' => $data['city'] ?? null,
            'membership_status' => MembershipStatusEnum::PENDING_APPROVAL,
            'eligibility_status' => EligibilityStatusEnum::NONE,
            'applied_at' => now(),
            'accepted_privacy_at' => now(),
            'accepted_terms_at' => now(),
        ]);

        $this->replaceHousehold($profile, $data);

        app(JoiningFeeService::class)->createUnpaid($profile);

        return $user;
    }

    /**
     * Set the next of kin and covered family members from application input.
     *
     * @param  array<string, mixed>  $data
     */
    public function replaceHousehold(MemberProfile $profile, array $data, string $source = FamilyMemberChange::SOURCE_REGISTRATION): void
    {
        $kin = $data['next_of_kin'] ?? [];

        if (filled($kin['name'] ?? null)) {
            $profile->nextOfKin()->updateOrCreate([], [
                'name' => $kin['name'],
                'relationship' => $kin['relationship'] ?? null,
                'phone' => $kin['phone'] ?? null,
            ]);
        }

        app(FamilyMemberService::class)->sync($profile, $this->familyRows($data), [
            'source' => $source,
            'changed_by' => auth()->id() ?? $profile->user_id,
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function admitExistingMember(User $user, array $data, ?User $admin, bool $logActivity = true): void
    {
        $profile = $user->memberProfile()->firstOrFail();
        $joinedAt = Date::parse($data['joined_at'])->startOfDay();

        $profile->update([
            'membership_number' => $data['membership_number'],
            'membership_status' => MembershipStatusEnum::APPROVED,
            'eligibility_status' => EligibilityStatusEnum::ELIGIBLE,
            'applied_at' => $joinedAt,
            'approved_at' => $joinedAt,
            'reviewed_by' => $admin?->id,
        ]);

        app(MembershipPeriodService::class)->open($profile, MembershipPeriod::SOURCE_EXISTING);

        $profile->joiningFeeObligation()->firstOrFail()->update([
            'status' => JoiningFeeStatusEnum::EXEMPT,
            'exemption_reason' => 'Existing member from before this system.',
        ]);

        MembershipEvent::create([
            'member_profile_id' => $profile->id,
            'type' => MembershipEvent::TYPE_EXISTING_MEMBER_ADDED,
            'actor_id' => $admin?->id,
            'reason' => 'existing_member',
            'note' => null,
            'reapply_after' => null,
        ]);

        if ($admin !== null && $logActivity) {
            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Added existing member',
                'target' => "{$user->name} (#{$profile->membership_number})",
            ]);
        }
    }

    /**
     * Flatten the submitted family fields into rows, skipping blank names.
     *
     * @param  array<string, mixed>  $data
     * @return list<array{relationship: FamilyRelationshipEnum, name: string}>
     */
    public function familyRows(array $data): array
    {
        $groups = [
            [FamilyRelationshipEnum::SPOUSE, [$data['spouse'] ?? null]],
            [FamilyRelationshipEnum::FATHER, [$data['father'] ?? null]],
            [FamilyRelationshipEnum::MOTHER, [$data['mother'] ?? null]],
            [FamilyRelationshipEnum::CHILD, $data['children'] ?? []],
            [FamilyRelationshipEnum::BROTHER, $data['brothers'] ?? []],
            [FamilyRelationshipEnum::SISTER, $data['sisters'] ?? []],
        ];

        $rows = [];

        foreach ($groups as [$relationship, $names]) {
            foreach ($names as $name) {
                $name = trim((string) $name);

                if ($name !== '') {
                    $rows[] = ['relationship' => $relationship, 'name' => $name];
                }
            }
        }

        return $rows;
    }
}
