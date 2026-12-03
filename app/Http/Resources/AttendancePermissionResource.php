<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AttendancePermissionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $type = $this->relationLoaded('permissionType') ? $this->permissionType : null;
        $persons = $this->relationLoaded('persons') ? $this->persons : collect();
        $primary = $persons->first();
        $primaryClass = $primary && $primary->relationLoaded('activeClassEnrollment')
            ? $primary->activeClassEnrollment?->schoolClass
            : null;

        return [
            'id' => $this->id,
            'permission_code' => $this->permission_code,
            'permission_type_id' => $this->permission_type_id,
            'type_code' => $type?->code,
            'type_name' => $type?->name,
            'attendance_impact' => $this->status === 'REJECTED'
                ? 'Ditolak (Alpa jika tidak hadir)'
                : ($this->free_gate ? ($type?->attendance_impact ?? 'Bebas Alpa RFID & Sinkron Mapel') : 'Wajib Lapor Wali Kelas'),
            'title' => $this->title,
            'student_names' => $persons->pluck('full_name')->values()->all(),
            'primary_student_name' => $primary?->full_name ?? '-',
            'primary_class_name' => $primaryClass?->class_name ?? '-',
            'primary_unit_placement' => $primary?->unit_placement ?? '-',
            'persons_count' => $persons->count(),
            'start_at' => $this->start_at?->format('Y-m-d H:i'),
            'end_at' => $this->end_at?->format('Y-m-d H:i'),
            'scope_type' => $this->scope_type,
            'free_gate' => (bool) $this->free_gate,
            'status' => $this->status,
            'approver_name' => $this->approver_name,
        ];
    }
}
