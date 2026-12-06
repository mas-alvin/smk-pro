<?php

namespace App\Http\Resources;

use App\Models\AcademicCalendarEvent;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin AcademicCalendarEvent
 */
class AcademicCalendarEventResource extends JsonResource
{
    private const array CATEGORY_LABELS = [
        'PKL' => 'PKL / Magang',
        'EXAM' => 'Ujian / Asesmen',
        'HOLIDAY' => 'Libur Sekolah',
        'EVENT' => 'Kegiatan Sekolah',
    ];

    /**
     * Transform only projected attributes into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $attributes = $this->resource->getAttributes();
        $payload = ['id' => $this->id];

        foreach ([
            'title',
            'event_type',
            'scope_type',
            'grade_level',
            'attendance_impact_label',
            'custom_min_check_in',
            'custom_on_time_end',
            'custom_max_check_in',
            'custom_min_check_out',
            'custom_max_check_out',
        ] as $field) {
            if (array_key_exists($field, $attributes)) {
                $payload[$field] = $this->{$field};
            }
        }

        if (array_key_exists('academic_year_id', $attributes)) {
            $payload['academic_year_id'] = (int) $this->academic_year_id;
        }

        if (array_key_exists('major_id', $attributes)) {
            $payload['major_id'] = $this->major_id !== null ? (int) $this->major_id : null;
        }

        if (array_key_exists('event_type', $attributes)) {
            $payload['category_label'] = self::CATEGORY_LABELS[$this->event_type] ?? 'Kegiatan Sekolah';
        }

        if (array_key_exists('start_date', $attributes)) {
            $payload['start_date'] = $this->start_date?->format('Y-m-d');
        }

        if (array_key_exists('end_date', $attributes)) {
            $payload['end_date'] = $this->end_date?->format('Y-m-d');
        }

        if (array_key_exists('affects_attendance', $attributes)) {
            $payload['affects_attendance'] = (bool) $this->affects_attendance;
        }

        if ($this->relationLoaded('targetClasses') || $this->relationLoaded('major')) {
            $classIds = $this->relationLoaded('targetClasses')
                ? $this->targetClasses->pluck('id')->map(fn ($id): int => (int) $id)->values()->all()
                : [];
            $classNames = $this->relationLoaded('targetClasses')
                ? $this->targetClasses->pluck('class_name')->values()->all()
                : [];

            $payload['class_ids'] = $classIds;
            $payload['target_label'] = match ($this->scope_type) {
                'JURUSAN' => $this->major ? "Jurusan: {$this->major->code} ({$this->major->campus_scope})" : 'Jurusan Tertentu',
                'TINGKAT' => $this->grade_level ? "Seluruh Kelas {$this->grade_level}" : 'Tingkat Kelas Tertentu',
                'ROMBEL' => ! empty($classNames) ? 'Rombel: '.implode(', ', $classNames) : 'Rombel Spesifik',
                default => 'Semua Kelas & Jurusan',
            };
        }

        if (array_key_exists('description', $attributes)) {
            $payload['description'] = $this->description;
        }

        return $payload;
    }
}
