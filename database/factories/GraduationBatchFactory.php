<?php

namespace Database\Factories;

use App\Models\AcademicYear;
use App\Models\GraduationBatch;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<GraduationBatch>
 */
class GraduationBatchFactory extends Factory
{
    protected $model = GraduationBatch::class;

    public function definition(): array
    {
        return [
            'academic_year_id' => AcademicYear::factory(),
            'educational_unit_uuid' => null,
            'generation_label' => 'Angkatan '.fake()->numberBetween(2024, 2028).' (Al-Kautsar)',
            'total_graduated' => fake()->numberBetween(5, 80),
            'decided_by_person_id' => null,
            'decided_by_name' => 'Kepala SMK Al-Mujtama',
            'graduated_at' => now(),
            'notes' => fake()->sentence(),
        ];
    }
}
