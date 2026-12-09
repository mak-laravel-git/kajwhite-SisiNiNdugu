<?php

namespace App\Actions\Fortify;

use App\Concerns\MemberRegistrationRules;
use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Enums\FamilyRelationshipEnum;
use App\Enums\MemberStatusEnum;
use App\Enums\RoleEnum;
use App\Models\MemberProfile;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Laravel\Fortify\Contracts\CreatesNewUsers;
use Spatie\Permission\Models\Role;

class CreateNewUser implements CreatesNewUsers
{
    use MemberRegistrationRules, PasswordValidationRules, ProfileValidationRules;

    /**
     * Validate and create a newly registered applicant: the account, its
     * member profile (pending approval, no membership number yet), next of
     * kin and the covered family members.
     *
     * @param  array<string, mixed>  $input
     */
    public function create(array $input): User
    {
        Validator::make($input, [
            ...$this->profileRules(),
            ...$this->memberRegistrationRules(),
            'password' => $this->passwordRules(),
        ])->validate();

        return DB::transaction(function () use ($input): User {
            $user = User::create([
                'name' => $input['name'],
                'email' => $input['email'],
                'password' => $input['password'],
            ]);

            Role::findOrCreate(RoleEnum::USER->value, RoleEnum::USER->guard());
            $user->assignRole(RoleEnum::USER->value);

            $profile = MemberProfile::create([
                'user_id' => $user->id,
                'phone' => $input['phone'],
                'country' => $input['country'],
                'state' => $input['state'],
                'city' => $input['city'],
                'status' => MemberStatusEnum::PENDING_APPROVAL,
                'applied_at' => now(),
                'accepted_privacy_at' => now(),
                'accepted_terms_at' => now(),
            ]);

            $profile->nextOfKin()->create([
                'name' => $input['next_of_kin']['name'],
                'relationship' => $input['next_of_kin']['relationship'],
                'phone' => $input['next_of_kin']['phone'],
            ]);

            $profile->familyMembers()->createMany($this->familyRows($input));

            return $user;
        });
    }

    /**
     * Flatten the submitted family fields into rows, skipping blank names.
     *
     * @param  array<string, mixed>  $input
     * @return list<array{relationship: FamilyRelationshipEnum, name: string}>
     */
    private function familyRows(array $input): array
    {
        $groups = [
            [FamilyRelationshipEnum::SPOUSE, [$input['spouse'] ?? null]],
            [FamilyRelationshipEnum::FATHER, [$input['father'] ?? null]],
            [FamilyRelationshipEnum::MOTHER, [$input['mother'] ?? null]],
            [FamilyRelationshipEnum::CHILD, $input['children'] ?? []],
            [FamilyRelationshipEnum::BROTHER, $input['brothers'] ?? []],
            [FamilyRelationshipEnum::SISTER, $input['sisters'] ?? []],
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
