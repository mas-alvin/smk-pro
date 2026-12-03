<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PersonCredentialResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $person = $this->relationLoaded('person') ? $this->person : null;
        $device = $this->relationLoaded('device') ? $this->device : null;

        return [
            'id' => $this->id,
            'person_id' => $this->person_id,
            'device_id' => $this->device_id,
            'credential_type' => $this->credential_type,
            'credential_value' => $this->credential_value,
            'status' => $this->status,
            'is_active' => (bool) $this->is_active,
            'owner_name' => $person?->full_name ?? 'Kartu Cadangan Standby',
            'owner_identity_number' => $person?->identity_number,
            'owner_unit_placement' => $person?->unit_placement ?? 'Data Center Pusat',
            'device_name' => $device?->device_name ?? 'Lintas Terminal Gate',
            'allowed_devices_count' => isset($this->allowed_devices_count) ? (int) $this->allowed_devices_count : 1,
            'issued_at' => $this->issued_at?->toIso8601String(),
            'blocked_at' => $this->blocked_at?->toIso8601String(),
        ];
    }
}
