<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StaffResource extends JsonResource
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
                'unit_placement' => $this->resource->unit_placement,
                'status' => $this->resource->status,
                'position_title' => $this->resource->position_title,
                'work_unit' => $this->resource->work_unit,
                'sso_role' => $this->resource->sso_role,
                'campus_location' => $this->resource->campus_location,
                'duty_status' => $this->resource->duty_status ?? 'Aktif',
                'rfid_uid' => $this->resource->rfid_uid ?? '-',
                'photo' => $this->resource->photo ?? null,
            ];
        }

        $profile = $this->relationLoaded('staffProfile') ? $this->staffProfile : null;
        $rfid = $this->relationLoaded('activeRfidCredential') ? $this->activeRfidCredential : null;

        return [
            'id' => $this->id,
            'full_name' => $this->full_name,
            'identity_number' => $this->identity_number,
            'unit_placement' => $this->unit_placement,
            'status' => $this->status,
            'position_title' => $profile?->position_title,
            'work_unit' => $profile?->work_unit,
            'sso_role' => $profile?->sso_role,
            'campus_location' => $profile?->campus_location,
            'duty_status' => $profile?->duty_status ?? 'Aktif',
            'rfid_uid' => $rfid?->credential_value ?? '-',
            'photo' => $profile?->photo,
        ];
    }
}
