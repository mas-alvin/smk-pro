<?php

namespace App\Http\Resources;

use App\Models\Subject;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Subject
 */
class SubjectResource extends JsonResource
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

        foreach (['subject_code', 'subject_name', 'subject_type', 'lead_teacher_name', 'status'] as $field) {
            if (array_key_exists($field, $attributes)) {
                $payload[$field] = $this->{$field};
            }
        }

        if (array_key_exists('major_id', $attributes)) {
            $payload['major_id'] = $this->major_id !== null ? (int) $this->major_id : null;
            $payload['major_code'] = $this->whenLoaded('major', fn (): ?string => $this->major?->code);
        }

        if (array_key_exists('weekly_hours', $attributes)) {
            $payload['weekly_hours'] = (int) $this->weekly_hours;
        }

        if (array_key_exists('description', $attributes)) {
            $payload['description'] = $this->description;
        }

        return $payload;
    }
}
