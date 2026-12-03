<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PermissionTypeResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'attendance_impact' => $this->attendance_impact,
            'requires_attachment' => (bool) $this->requires_attachment,
            'free_gate' => (bool) $this->free_gate,
            'approver_role' => $this->approver_role,
            'is_active' => (bool) $this->is_active,
        ];
    }
}
