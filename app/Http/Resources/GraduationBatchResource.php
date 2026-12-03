<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GraduationBatchResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'generation_label' => $this->generation_label,
            'total_graduated' => $this->total_graduated,
            'decided_by_name' => $this->decided_by_name ?? ($this->relationLoaded('decidedByPerson') ? $this->decidedByPerson?->full_name : null),
            'graduated_at' => $this->graduated_at?->toIso8601String(),
        ];
    }
}
