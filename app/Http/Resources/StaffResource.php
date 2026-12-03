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
        ];
    }
}
