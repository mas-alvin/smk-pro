<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DormitoryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'building' => $this->building,
            'room_name' => $this->room_name,
            'campus' => $this->campus,
            'capacity' => (int) $this->capacity,
            'occupied' => (int) $this->occupied,
            'supervisor' => $this->supervisor,
            'status' => $this->status,
        ];
    }
}
