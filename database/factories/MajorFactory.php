<?php

namespace Database\Factories;

use App\Models\Major;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Major>
 */
class MajorFactory extends Factory
{
    protected $model = Major::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'uuid' => (string) Str::uuid(),
            'code' => strtoupper(fake()->unique()->lexify('JUR???')),
            'name' => fake()->words(3, true),
            'field' => 'Teknologi Informasi & Komunikasi',
            'campus_scope' => 'Putra & Putri',
            'head_name' => fake()->name(),
            'accreditation' => 'A (Unggul)',
            'spmb_quota' => 72,
            'status' => 'ACTIVE',
            'description' => fake()->paragraph(),
        ];
    }
}
