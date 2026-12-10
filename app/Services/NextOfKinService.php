<?php

namespace App\Services;

use App\Models\MemberProfile;
use App\Models\NextOfKin;

class NextOfKinService
{
    /**
     * The profile's next of kin in the shape the UI consumes (empty strings
     * when none has been recorded yet).
     *
     * @return array{name: string, relationship: string, contactNumber: string}
     */
    public function forProfile(?MemberProfile $profile): array
    {
        $kin = $profile?->nextOfKin;

        return [
            'name' => $kin->name ?? '',
            'relationship' => $kin->relationship ?? '',
            'contactNumber' => $kin->phone ?? '',
        ];
    }

    /**
     * Create or replace the single next-of-kin record of a profile.
     *
     * @param  array{name: string, relationship: string, contactNumber: string}  $data
     */
    public function save(MemberProfile $profile, array $data): NextOfKin
    {
        return NextOfKin::updateOrCreate(
            ['member_profile_id' => $profile->id],
            [
                'name' => trim($data['name']),
                'relationship' => $data['relationship'],
                'phone' => trim($data['contactNumber']),
            ],
        );
    }
}
