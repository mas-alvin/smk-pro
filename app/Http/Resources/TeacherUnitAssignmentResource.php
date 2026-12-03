<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TeacherUnitAssignmentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $person = $this->relationLoaded('person') ? $this->person : null;

        return [
            'id' => $this->id,
            'person_id' => $this->person_id,
            'teacher_name' => $person?->full_name,
            'teacher_unit' => $person?->unit_placement,
            'placement_label' => $this->placement_label,
            'morning_slot' => [
                'campus' => $this->morning_unit,
                'time' => $this->morning_time,
                'subject' => $this->morning_subject,
                'room' => $this->morning_room,
            ],
            'afternoon_slot' => [
                'campus' => $this->afternoon_unit,
                'time' => $this->afternoon_time,
                'subject' => $this->afternoon_subject,
                'room' => $this->afternoon_room,
            ],
        ];
    }
}
