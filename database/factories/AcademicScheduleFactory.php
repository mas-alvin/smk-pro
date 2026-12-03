<?php

namespace Database\Factories;

use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\SchoolClass;
use App\Models\Subject;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<AcademicSchedule>
 */
class AcademicScheduleFactory extends Factory
{
    protected $model = AcademicSchedule::class;

    private static int $slotSeq = 0;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $days = ['SABTU', 'AHAD', 'SENIN', 'SELASA', 'RABU', 'KAMIS'];
        $jps = ['JP1', 'JP2', 'JP3'];
        $idx = self::$slotSeq++;

        return [
            'schedule_uuid' => (string) Str::uuid(),
            'academic_year_id' => AcademicYear::factory(),
            'class_id' => SchoolClass::factory(),
            'subject_id' => Subject::factory(),
            'teacher_name' => fake()->name(),
            'campus_unit' => 'Putra',
            'day_name' => $days[$idx % count($days)],
            'jp_slot' => $jps[intdiv($idx, count($days)) % count($jps)],
            'time_range' => '07:30 - 08:40',
            'jp_count' => 2,
            'category' => 'PRODUKTIF',
            'room_name' => 'Lab PPLG 1',
            'notes' => fake()->sentence(),
            'status' => 'ACTIVE',
        ];
    }
}
