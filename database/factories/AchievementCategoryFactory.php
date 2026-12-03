<?php

namespace Database\Factories;

use App\Models\AchievementCategory;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AchievementCategory>
 */
class AchievementCategoryFactory extends Factory
{
    protected $model = AchievementCategory::class;

    public function definition(): array
    {
        return [
            'name' => fake()->words(3, true),
            'level' => fake()->randomElement(['Sekolah', 'Lembaga', 'Kabupaten', 'Provinsi / Nasional']),
            'default_points' => fake()->randomElement([15, 25, 40, 50]),
            'description' => fake()->sentence(),
        ];
    }
}
