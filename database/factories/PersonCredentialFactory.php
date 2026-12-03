<?php

namespace Database\Factories;

use App\Models\Person;
use App\Models\PersonCredential;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PersonCredential>
 */
class PersonCredentialFactory extends Factory
{
    protected $model = PersonCredential::class;

    public function definition(): array
    {
        return [
            'person_id' => Person::factory(),
            'device_id' => null,
            'credential_type' => 'RFID',
            'credential_value' => strtoupper(implode(':', fake()->randomElements(
                ['A1', 'B2', 'C3', 'D4', 'E5', 'F6', '12', '34', '56', '78', '9A', 'BC'],
                4,
            ))).':'.fake()->unique()->numerify('##'),
            'status' => 'ACTIVE',
            'is_active' => true,
            'block_reason' => null,
            'issued_at' => now(),
            'blocked_at' => null,
        ];
    }
}
