<?php

namespace Database\Factories;

use App\Enums\ChangeRequestStatusEnum;
use App\Models\MemberProfile;
use App\Models\MembershipChangeRequest;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MembershipChangeRequest>
 */
class MembershipChangeRequestFactory extends Factory
{
    protected $model = MembershipChangeRequest::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'member_profile_id' => MemberProfile::factory(),
            'requested_by' => fn (array $attributes): int => MemberProfile::query()
                ->findOrFail($attributes['member_profile_id'])
                ->user_id,
            'reviewed_by' => null,
            'message' => fake()->sentence(),
            'proposed' => [
                'profile' => [
                    'phone' => '2405550199',
                    'city' => 'Arlington',
                ],
            ],
            'status' => ChangeRequestStatusEnum::PENDING,
            'admin_response' => null,
            'resolved_at' => null,
        ];
    }

    public function forProfile(MemberProfile $profile): static
    {
        return $this->state(fn (): array => [
            'member_profile_id' => $profile->id,
            'requested_by' => $profile->user_id,
        ]);
    }

    public function applied(?User $admin = null): static
    {
        return $this->state(fn (): array => [
            'status' => ChangeRequestStatusEnum::APPLIED,
            'reviewed_by' => $admin?->id ?? User::factory(),
            'resolved_at' => now(),
            'admin_response' => 'Applied as requested.',
        ]);
    }

    public function declined(?User $admin = null): static
    {
        return $this->state(fn (): array => [
            'status' => ChangeRequestStatusEnum::DECLINED,
            'reviewed_by' => $admin?->id ?? User::factory(),
            'resolved_at' => now(),
            'admin_response' => 'Unable to apply these changes.',
        ]);
    }
}
