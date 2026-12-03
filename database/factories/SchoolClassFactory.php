<?php

namespace Database\Factories;

use App\Models\AcademicYear;
use App\Models\Major;
use App\Models\SchoolClass;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<SchoolClass>
 */
class SchoolClassFactory extends Factory
{
    protected $model = SchoolClass::class;

    private static int $codeSeq = 1;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $seq = self::$codeSeq++;

        return [
            'class_uuid' => (string) Str::uuid(),
            'academic_year_id' => AcademicYear::factory(),
            'major_id' => Major::factory(),
            'class_code' => "KLS-{$seq}",
            'class_name' => "X Kejuruan {$seq}",
            'grade_level' => 'X',
            'campus_unit' => 'Putra',
            'homeroom_teacher_name' => fake()->name(),
            'capacity' => 36,
            'students_count' => 30,
            'status' => 'ACTIVE',
            'notes' => fake()->sentence(),
        ];
    }
}
