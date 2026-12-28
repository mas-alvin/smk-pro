<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        if ($this->resource instanceof \stdClass) {
            return [
                'id' => $this->resource->id,
                'full_name' => $this->resource->full_name,
                'identity_number' => $this->resource->identity_number,
                'gender' => $this->resource->gender,
                'unit_placement' => $this->resource->unit_placement,
                'status' => $this->resource->status,
                'class_id' => $this->resource->class_id,
                'class_name' => $this->resource->class_name,
                'major_code' => $this->resource->major_code,
                'major_name' => $this->resource->major_name,
                'homeroom_teacher_name' => $this->resource->homeroom_teacher_name,
                'rfid_uid' => $this->resource->rfid_uid ?? 'BELUM-TAUT',
                'photo' => $this->resource->photo ?? null,
            ];
        }

        $profile = $this->relationLoaded('studentProfile') ? $this->studentProfile : null;
        $enrollment = $this->relationLoaded('activeClassEnrollment') ? $this->activeClassEnrollment : null;
        $schoolClass = $enrollment && $enrollment->relationLoaded('schoolClass') ? $enrollment->schoolClass : null;
        $major = $schoolClass && $schoolClass->relationLoaded('major') ? $schoolClass->major : null;
        $rfid = $this->relationLoaded('activeRfidCredential') ? $this->activeRfidCredential : null;

        return [
            'id' => $this->id,
            'full_name' => $this->full_name,
            'identity_number' => $this->identity_number,
            'gender' => $this->gender,
            'unit_placement' => $this->unit_placement,
            'status' => $this->status,
            'class_id' => $schoolClass?->id,
            'class_name' => $schoolClass?->class_name,
            'major_code' => $major?->code,
            'major_name' => $major?->name,
            'homeroom_teacher_name' => $schoolClass?->homeroom_teacher_name,
            'rfid_uid' => $rfid?->credential_value ?? 'BELUM-TAUT',
            'photo' => $profile?->photo,
        ];
    }
}
