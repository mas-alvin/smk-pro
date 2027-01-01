<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TeacherResource extends JsonResource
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
                'teacher_category' => $this->resource->teacher_category,
                'main_subject' => $this->resource->main_subject,
                'role_title' => $this->resource->role_title,
                'phone' => $this->resource->phone,
                'sso_account' => $this->resource->sso_account,
                'cross_campus' => (bool) ($this->resource->cross_campus ?? false),
                'photo' => $this->resource->photo ?? null,
            ];
        }

        $profile = $this->relationLoaded('teacherProfile') ? $this->teacherProfile : null;

        return [
            'id' => $this->id,
            'full_name' => $this->full_name,
            'identity_number' => $this->identity_number,
            'gender' => $this->gender,
            'unit_placement' => $this->unit_placement,
            'status' => $this->status,
            'teacher_category' => $profile?->teacher_category,
            'main_subject' => $profile?->main_subject,
            'role_title' => $profile?->role_title,
            'phone' => $profile?->phone,
            'sso_account' => $profile?->sso_account,
            'cross_campus' => (bool) ($profile?->cross_campus ?? false),
            'photo' => $profile?->photo,
        ];
    }
}
