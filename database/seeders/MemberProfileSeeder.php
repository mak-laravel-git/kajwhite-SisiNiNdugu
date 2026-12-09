<?php

namespace Database\Seeders;

use App\Enums\FamilyRelationshipEnum;
use App\Enums\RoleEnum;
use App\Models\FamilyMember;
use App\Models\MemberProfile;
use App\Models\NextOfKin;
use App\Models\User;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;

/**
 * Demo members across every membership status, for local development only.
 * Run manually: php artisan db:seed --class=MemberProfileSeeder
 */
class MemberProfileSeeder extends Seeder
{
    public function run(): void
    {
        Role::findOrCreate(RoleEnum::USER->value, RoleEnum::USER->guard());

        $plan = [
            ['eligible', 6], ['probationary', 4], ['overdue', 1], ['rejected', 1], ['pending', 3],
        ];
        $number = (int) MemberProfile::max('membership_number');

        foreach ($plan as [$state, $count]) {
            for ($i = 0; $i < $count; $i++) {
                $user = User::factory()->create();
                $user->assignRole(RoleEnum::USER->value);

                $factory = MemberProfile::factory()->state(['user_id' => $user->id]);
                $isApproved = in_array($state, ['eligible', 'probationary', 'overdue'], true);

                if ($state !== 'pending') {
                    $factory = $factory->{$state}();
                }

                $profile = $factory->create($isApproved ? ['membership_number' => ++$number] : []);

                NextOfKin::factory()->create(['member_profile_id' => $profile->id]);
                FamilyMember::factory()->create([
                    'member_profile_id' => $profile->id,
                    'relationship' => FamilyRelationshipEnum::SPOUSE,
                ]);
            }
        }
    }
}
