<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PromotionCandidateResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'full_name' => $this->full_name,
            'identity_number' => $this->identity_number,
            'unit_placement' => $this->unit_placement,
            'status' => $this->status,
            'class_id' => (int) $this->class_id,
            'class_name' => $this->class_name,
            'grade_level' => $this->grade_level,
            'major_id' => (int) $this->major_id,
            'major_code' => $this->major_code,
            'major_name' => $this->major_name,
        ];
    }
}
