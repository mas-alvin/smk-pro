<?php

namespace Database\Factories;

use App\Models\Subject;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Subject>
 */
class SubjectFactory extends Factory
{
    protected $model = Subject::class;

    private static int $codeSequence = 100;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $seq = self::$codeSequence++;

        return [
            'subject_code' => "MPL-{$seq}",
            'subject_name' => fake()->words(3, true),
            'major_id' => null,
            'subject_type' => 'Kejuruan Produktif',
            'weekly_hours' => 4,
            'lead_teacher_name' => fake()->name(),
            'description' => fake()->sentence(),
            'status' => 'ACTIVE',
        ];
    }
}
