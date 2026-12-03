<?php

namespace Database\Factories;

use App\Models\AcademicYear;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<AcademicYear>
 */
class AcademicYearFactory extends Factory
{
    protected $model = AcademicYear::class;

    private static int $yearSequence = 2030;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $startYear = self::$yearSequence++;
        $endYear = $startYear + 1;

        return [
            'uuid' => (string) Str::uuid(),
            'name' => "{$startYear}/{$endYear}",
            'start_date' => "{$startYear}-07-13",
            'end_date' => "{$endYear}-06-19",
            'is_active' => false,
            'status' => 'SCHEDULED',
            'notes' => fake()->sentence(),
        ];
    }

    public function active(): static
    {
        return $this->state(fn (): array => [
            'is_active' => true,
            'status' => 'ACTIVE',
        ]);
    }

    public function archived(): static
    {
        return $this->state(fn (): array => [
            'is_active' => false,
            'status' => 'ARCHIVED',
        ]);
    }
}
