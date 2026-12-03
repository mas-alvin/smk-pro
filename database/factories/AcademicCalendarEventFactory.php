<?php

namespace Database\Factories;

use App\Models\AcademicCalendarEvent;
use App\Models\AcademicYear;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AcademicCalendarEvent>
 */
class AcademicCalendarEventFactory extends Factory
{
    protected $model = AcademicCalendarEvent::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'academic_year_id' => AcademicYear::factory(),
            'title' => fake()->sentence(4),
            'event_type' => 'EVENT',
            'scope_type' => 'ALL',
            'major_id' => null,
            'grade_level' => null,
            'start_date' => '2026-12-05',
            'end_date' => '2026-12-06',
            'affects_attendance' => false,
            'attendance_impact_label' => 'Hari Efektif (Wajib Tap Pagi)',
            'description' => fake()->paragraph(),
        ];
    }
}
