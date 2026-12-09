<?php

namespace Database\Factories;

use App\Models\AdminActivity;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AdminActivity>
 */
class AdminActivityFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'admin_id' => User::factory(),
            'action' => 'Approved membership application',
            'target' => fake()->name(),
        ];
    }
}
