<?php

namespace Database\Factories;

use App\Models\AttendancePermission;
use App\Models\PermissionType;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<AttendancePermission>
 */
class AttendancePermissionFactory extends Factory
{
    protected $model = AttendancePermission::class;

    public function definition(): array
    {
        return [
            'permission_uuid' => (string) Str::uuid(),
            'permission_code' => 'PRZ-'.fake()->unique()->numerify('2026-###'),
            'permission_type_id' => PermissionType::factory(),
            'title' => fake()->sentence(4),
            'reason' => fake()->paragraph(),
            'start_at' => now(),
            'end_at' => now()->addHours(4),
            'scope_type' => 'PARTIAL_HOURS',
            'free_gate' => true,
            'status' => 'SUBMITTED',
            'requested_by_person_id' => null,
            'approved_by_person_id' => null,
            'approver_name' => null,
            'approved_at' => null,
        ];
    }
}
