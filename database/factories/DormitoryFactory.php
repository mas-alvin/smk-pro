<?php

namespace Database\Factories;

use App\Models\Dormitory;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Dormitory>
 */
class DormitoryFactory extends Factory
{
    protected $model = Dormitory::class;

    public function definition(): array
    {
        return [
            'code' => 'KMR-'.fake()->unique()->numerify('###'),
            'building' => 'Gedung Al-Ghazali (Putra)',
            'room_name' => 'Kamar '.fake()->numberBetween(1, 20),
            'campus' => fake()->randomElement(['Putra', 'Putri']),
            'capacity' => 16,
            'occupied' => fake()->numberBetween(8, 16),
            'supervisor' => fake()->name(),
            'status' => 'Tersedia',
            'notes' => fake()->sentence(),
        ];
    }
}
