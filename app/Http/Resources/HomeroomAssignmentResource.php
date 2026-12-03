<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class HomeroomAssignmentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $schoolClass = $this->relationLoaded('schoolClass') ? $this->schoolClass : null;
        $year = $this->relationLoaded('academicYear') ? $this->academicYear : null;
        $homeroom = $this->relationLoaded('homeroomPerson') ? $this->homeroomPerson : null;
        $counselor = $this->relationLoaded('counselorPerson') ? $this->counselorPerson : null;

        return [
            'id' => $this->id,
            'assignment_uuid' => $this->assignment_uuid,
            'class_id' => $this->class_id,
            'class_name' => $schoolClass?->class_name,
            'campus_unit' => $schoolClass?->campus_unit,
            'students_count' => $schoolClass?->students_count ?? 0,
            'academic_year_id' => $this->academic_year_id,
            'academic_year_name' => $year?->name,
            'homeroom_person_id' => $this->homeroom_person_id,
            'homeroom_name' => $homeroom?->full_name,
            'counselor_person_id' => $this->counselor_person_id,
            'counselor_name' => $counselor?->full_name,
            'sk_number' => $this->sk_number,
            'start_date' => $this->start_date?->format('Y-m-d'),
            'is_active' => (bool) $this->is_active,
        ];
    }
}
