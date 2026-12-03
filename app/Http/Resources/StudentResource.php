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
        ];
    }
}
