<?php

namespace Database\Factories;

use App\Models\SmsLog;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<SmsLog>
 */
class SmsLogFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => null,
            'to' => fake()->numerify('+1202555####'),
            'event' => 'campaign_published',
            'body' => fake()->sentence(10),
            'driver' => 'log',
            'status' => 'logged',
            'provider_message_id' => null,
            'error' => null,
        ];
    }
}
