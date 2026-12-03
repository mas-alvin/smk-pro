<?php

namespace Database\Factories;

use App\Models\Person;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Person>
 */
class PersonFactory extends Factory
{
    protected $model = Person::class;

    public function definition(): array
    {
        $isPutra = fake()->boolean(55);

        return [
            'central_user_uuid' => (string) Str::uuid(),
            'educational_unit_uuid' => $isPutra
                ? '11111111-1111-4111-8111-111111111101'
                : '22222222-2222-4222-8222-222222222202',
            'unit_code' => $isPutra ? 'UNIT-SMK-PA' : 'UNIT-SMK-PI',
            'unit_placement' => $isPutra ? 'Putra' : 'Putri',
            'person_type' => 'STUDENT',
            'full_name' => fake()->name($isPutra ? 'male' : 'female'),
            'gender' => $isPutra ? 'L' : 'P',
            'identity_number' => fake()->unique()->numerify('008#######'),
            'guardian_phone' => '08'.fake()->numerify('##########'),
            'status' => 'ACTIVE',
            'notes' => fake()->optional()->sentence(),
            'synced_at' => now(),
        ];
    }
}
