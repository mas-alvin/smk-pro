<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudentPointTransactionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $person = $this->relationLoaded('person') ? $this->person : null;
        $schoolClass = $this->relationLoaded('schoolClass') ? $this->schoolClass : null;
        $achCat = $this->relationLoaded('achievementCategory') ? $this->achievementCategory : null;
        $vioCat = $this->relationLoaded('violationCategory') ? $this->violationCategory : null;

        return [
            'id' => $this->id,
            'code' => ($this->kind === 'PRESTASI' ? 'PNT-' : 'VIO-').str_pad((string) $this->id, 3, '0', STR_PAD_LEFT),
            'person_id' => $this->person_id,
            'student_name' => $person?->full_name ?? '-',
            'unit_placement' => $person?->unit_placement ?? 'Putra',
            'class_name' => $schoolClass?->class_name ?? '-',
            'kind' => $this->kind,
            'is_positive' => (bool) $this->is_positive,
            'category_name' => $this->is_positive
                ? ($achCat?->name ?? 'Prestasi Umum')
                : ($vioCat?->name ?? 'Pelanggaran Tata Tertib'),
            'severity' => $vioCat?->severity ?? 'Sedang',
            'title' => $this->title,
            'points' => (int) $this->points,
            'handler_name' => $this->handler_name,
            'status' => $this->status,
            'recorded_at' => $this->recorded_at?->format('Y-m-d'),
        ];
    }
}
