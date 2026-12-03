<?php

namespace Database\Factories;

use App\Models\AcademicYear;
use App\Models\HomeroomAssignment;
use App\Models\Person;
use App\Models\SchoolClass;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<HomeroomAssignment>
 */
class HomeroomAssignmentFactory extends Factory
{
    protected $model = HomeroomAssignment::class;

    public function definition(): array
    {
        return [
            'assignment_uuid' => (string) Str::uuid(),
            'class_id' => SchoolClass::factory(),
            'academic_year_id' => AcademicYear::factory(),
            'homeroom_person_id' => Person::factory()->state(['person_type' => 'TEACHER']),
            'counselor_person_id' => Person::factory()->state(['person_type' => 'TEACHER']),
            'sk_number' => 'SK/WK/2026/'.fake()->unique()->numerify('###'),
            'start_date' => '2026-07-13',
            'end_date' => null,
            'is_active' => true,
            'notes' => fake()->sentence(),
        ];
    }
}
