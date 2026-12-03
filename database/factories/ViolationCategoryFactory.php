<?php

namespace Database\Factories;

use App\Models\ViolationCategory;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ViolationCategory>
 */
class ViolationCategoryFactory extends Factory
{
    protected $model = ViolationCategory::class;

    public function definition(): array
    {
        return [
            'name' => fake()->words(3, true),
            'severity' => fake()->randomElement(['Ringan', 'Sedang', 'Berat']),
            'default_points' => fake()->randomElement([5, 10, 15, 25, 35]),
            'default_sanction' => fake()->sentence(),
        ];
    }
}
