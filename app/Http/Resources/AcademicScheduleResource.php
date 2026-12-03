<?php

namespace App\Http\Resources;

use App\Models\AcademicSchedule;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin AcademicSchedule
 */
class AcademicScheduleResource extends JsonResource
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

        foreach (['schedule_uuid', 'teacher_name', 'campus_unit', 'day_name', 'jp_slot', 'time_range', 'category', 'room_name', 'status'] as $field) {
            if (array_key_exists($field, $attributes)) {
                $payload[$field] = $this->{$field};
            }
        }

        foreach (['academic_year_id', 'class_id', 'subject_id', 'jp_count'] as $intField) {
            if (array_key_exists($intField, $attributes)) {
                $payload[$intField] = (int) $this->{$intField};
            }
        }

        if ($this->relationLoaded('subject')) {
            $payload['subject_code'] = $this->subject?->subject_code;
            $payload['subject_name'] = $this->subject?->subject_name;
        }

        if ($this->relationLoaded('schoolClass')) {
            $payload['class_name'] = $this->schoolClass?->class_name;
        }

        if (array_key_exists('notes', $attributes)) {
            $payload['notes'] = $this->notes;
        }

        return $payload;
    }
}
