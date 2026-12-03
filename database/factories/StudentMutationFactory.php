<?php

namespace Database\Factories;

use App\Models\AcademicYear;
use App\Models\Person;
use App\Models\StudentMutation;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<StudentMutation>
 */
class StudentMutationFactory extends Factory
{
    protected $model = StudentMutation::class;

    public function definition(): array
    {
        return [
            'mutation_uuid' => (string) Str::uuid(),
            'person_id' => Person::factory(),
            'academic_year_id' => AcademicYear::factory(),
            'from_class_id' => null,
            'target_class_id' => null,
            'mutation_type' => 'MUTATION_IN',
            'effective_date' => now()->toDateString(),
            'external_school_name' => 'SMK Negeri 1 Pamekasan',
            'certificate_number' => 'MUT/'.fake()->numerify('2026/###'),
            'reason' => fake()->sentence(),
            'verification_status' => 'VERIFIED',
            'recorded_by_person_id' => null,
            'recorded_by_name' => 'Operator Akademik',
            'approved_at' => now(),
        ];
    }
}
