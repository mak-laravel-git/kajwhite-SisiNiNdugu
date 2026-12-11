<?php

namespace Database\Seeders;

use App\Enums\EligibilityStatusEnum;
use App\Enums\FamilyRelationshipEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\FamilyMember;
use App\Models\JoiningFeeObligation;
use App\Models\JoiningFeeSubmission;
use App\Models\MemberProfile;
use App\Models\NextOfKin;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $created = 0;

        foreach ($this->users() as $userData) {
            $user = User::updateOrCreate(
                ['email' => $userData['email']],
                [
                    'name' => $userData['name'],
                    'password' => Hash::make($userData['password']),
                    'email_verified_at' => now(),
                ]
            );

            $role = $userData['role'] ?? null;

            if ($role && RoleEnum::from($role)) {
                $user->syncRoles([$role]);
            }

            if ($role === RoleEnum::USER->value) {
                $this->seedClaimReadyMember($user);
            }

            $created++;
        }

        $this->command->info("Users: {$created} created/updated.");
    }

    /**
     * Dev member account that can file bereavement claims (approved + eligible).
     */
    private function seedClaimReadyMember(User $user): void
    {
        $existing = MemberProfile::query()->where('user_id', $user->id)->first();
        $membershipNumber = $existing?->membership_number
            ?? (((int) MemberProfile::query()->max('membership_number')) + 1);

        $profile = MemberProfile::updateOrCreate(
            ['user_id' => $user->id],
            [
                'phone' => '+1 202-555-0100',
                'country' => 'USA',
                'state' => 'Maryland',
                'city' => 'Silver Spring',
                'membership_number' => $membershipNumber,
                'membership_status' => MembershipStatusEnum::APPROVED,
                'eligibility_status' => EligibilityStatusEnum::ELIGIBLE,
                'applied_at' => now()->subDays(120),
                'approved_at' => now()->subDays(100),
                'probation_start_date' => now()->subDays(100),
                'probation_end_date' => now()->subDays(10),
                'accepted_privacy_at' => now()->subDays(120),
                'accepted_terms_at' => now()->subDays(120),
            ],
        );

        NextOfKin::updateOrCreate(
            ['member_profile_id' => $profile->id],
            [
                'name' => 'Dev Next of Kin',
                'relationship' => 'Spouse',
                'phone' => '+1 202-555-0199',
            ],
        );

        if (! $profile->familyMembers()->exists()) {
            FamilyMember::factory()->create([
                'member_profile_id' => $profile->id,
                'relationship' => FamilyRelationshipEnum::SPOUSE,
                'name' => 'Dev Spouse',
            ]);
        }

        $obligation = JoiningFeeObligation::updateOrCreate(
            ['member_profile_id' => $profile->id],
            [
                'amount_cents' => JoiningFeeObligation::AMOUNT_CENTS,
                'status' => JoiningFeeStatusEnum::VERIFIED,
                'verified_at' => now()->subDays(100),
            ],
        );

        if ($obligation->submissions()->where('status', JoiningFeeSubmission::STATUS_SUBMITTED)->doesntExist()) {
            JoiningFeeSubmission::factory()->create([
                'joining_fee_obligation_id' => $obligation->id,
                'paid_at' => now()->subDays(100)->toDateString(),
                'status' => JoiningFeeSubmission::STATUS_SUBMITTED,
                'reference' => 'SEED-ZELLE-001',
            ]);
        }
    }

    /**
     * @return list<array{name: string, email: string, password: string, role: string}>
     */
    private function users(): array
    {
        return [
            [
                'name' => 'Super Admin',
                'email' => 'superadmin@dev.com',
                'password' => 'superadmin@dev.com',
                'role' => RoleEnum::SUPER_ADMIN->value,
            ],
            [
                'name' => 'Admin',
                'email' => 'admin@dev.com',
                'password' => 'admin@dev.com',
                'role' => RoleEnum::ADMIN->value,
            ],
            [
                'name' => 'Editor',
                'email' => 'editor@dev.com',
                'password' => 'editor@dev.com',
                'role' => RoleEnum::EDITOR->value,
            ],
            [
                'name' => 'Author',
                'email' => 'author@dev.com',
                'password' => 'author@dev.com',
                'role' => RoleEnum::AUTHOR->value,
            ],
            [
                'name' => 'Viewer',
                'email' => 'viewer@dev.com',
                'password' => 'viewer@dev.com',
                'role' => RoleEnum::VIEWER->value,
            ],
            [
                'name' => 'User',
                'email' => 'user@dev.com',
                'password' => 'user@dev.com',
                'role' => RoleEnum::USER->value,
            ],
        ];
    }
}
