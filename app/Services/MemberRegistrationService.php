<?php

namespace App\Services;

use App\Enums\EligibilityStatusEnum;
use App\Enums\FamilyRelationshipEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\MemberAccountCreatedNotification;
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
        return DB::transaction(fn (): User => $this->createMemberAccount($data));
    }

    /**
     * Admin-created applicant: system temporary password, pending approval,
     * activation email with password-reset link. Password is never returned.
     *
     * @param  array<string, mixed>  $data  validated admin create input
     */
    public function createByAdmin(array $data): User
    {
        $temporaryPassword = Str::password();

        $user = DB::transaction(function () use ($data, $temporaryPassword): User {
            return $this->createMemberAccount([
                ...$data,
                'password' => $temporaryPassword,
            ]);
        });

        $token = Password::broker()->createToken($user);
        $activationUrl = url(route('password.reset', [
            'token' => $token,
            'email' => $user->getEmailForPasswordReset(),
        ], false));

        $user->notify(new MemberAccountCreatedNotification($temporaryPassword, $activationUrl));

        return $user;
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
            'phone' => $data['phone'],
            'country' => $data['country'],
            'state' => $data['state'],
            'city' => $data['city'],
            'membership_status' => MembershipStatusEnum::PENDING_APPROVAL,
            'eligibility_status' => EligibilityStatusEnum::NONE,
            'applied_at' => now(),
            'accepted_privacy_at' => now(),
            'accepted_terms_at' => now(),
        ]);

        $profile->nextOfKin()->create([
            'name' => $data['next_of_kin']['name'],
            'relationship' => $data['next_of_kin']['relationship'],
            'phone' => $data['next_of_kin']['phone'],
        ]);

        $profile->familyMembers()->createMany($this->familyRows($data));

        app(JoiningFeeService::class)->createUnpaid($profile);

        return $user;
    }

    /**
     * Flatten the submitted family fields into rows, skipping blank names.
     *
     * @param  array<string, mixed>  $data
     * @return list<array{relationship: FamilyRelationshipEnum, name: string}>
     */
    private function familyRows(array $data): array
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
