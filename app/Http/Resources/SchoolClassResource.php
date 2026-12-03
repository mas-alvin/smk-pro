<?php

namespace App\Http\Resources;

use App\Models\SchoolClass;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin SchoolClass
 */
class SchoolClassResource extends JsonResource
{
    /**
     * Transform only projected attributes into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $attributes = $this->resource->getAttributes();
        $payload = ['id' => $this->id];

        foreach (['class_uuid', 'class_code', 'class_name', 'grade_level', 'campus_unit', 'homeroom_teacher_name', 'status'] as $field) {
            if (array_key_exists($field, $attributes)) {
                $payload[$field] = $this->{$field};
            }
        }

        if (array_key_exists('academic_year_id', $attributes)) {
            $payload['academic_year_id'] = (int) $this->academic_year_id;
            $payload['academic_year_name'] = $this->whenLoaded('academicYear', fn (): ?string => $this->academicYear?->name);
        }

        if (array_key_exists('major_id', $attributes)) {
            $payload['major_id'] = (int) $this->major_id;
            $payload['major_code'] = $this->whenLoaded('major', fn (): ?string => $this->major?->code);
        }

        if (array_key_exists('capacity', $attributes)) {
            $payload['capacity'] = (int) $this->capacity;
        }

        if (array_key_exists('students_count', $attributes)) {
            $payload['students_count'] = (int) $this->students_count;
        }

        if (array_key_exists('notes', $attributes)) {
            $payload['notes'] = $this->notes;
        }

        return $payload;
    }
}
