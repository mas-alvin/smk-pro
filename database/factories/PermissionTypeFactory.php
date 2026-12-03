<?php

namespace Database\Factories;

use App\Models\PermissionType;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PermissionType>
 */
class PermissionTypeFactory extends Factory
{
    protected $model = PermissionType::class;

    public function definition(): array
    {
        return [
            'code' => strtoupper(fake()->unique()->lexify('IZIN_????')),
            'name' => fake()->words(3, true),
            'attendance_impact' => 'Izin Resmi (EXCUSED)',
            'requires_attachment' => true,
            'free_gate' => true,
            'approver_role' => 'Wali Kelas & Guru BK',
            'description' => fake()->sentence(),
            'is_active' => true,
        ];
    }
}
