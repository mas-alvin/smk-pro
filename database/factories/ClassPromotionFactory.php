<?php

namespace Database\Factories;

use App\Models\AcademicYear;
use App\Models\ClassPromotion;
use App\Models\SchoolClass;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ClassPromotion>
 */
class ClassPromotionFactory extends Factory
{
    protected $model = ClassPromotion::class;

    public function definition(): array
    {
        return [
            'academic_year_id' => AcademicYear::factory(),
            'from_class_id' => SchoolClass::factory(),
            'to_class_id' => SchoolClass::factory(),
            'promoted_count' => fake()->numberBetween(1, 30),
            'executed_by_person_id' => null,
            'executed_by_name' => 'Operator Kurikulum',
            'executed_at' => now(),
            'notes' => fake()->sentence(),
        ];
    }
}
