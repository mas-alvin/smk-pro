<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ClassPromotionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'from_class_id' => $this->from_class_id,
            'from_class_name' => $this->relationLoaded('fromClass') ? $this->fromClass?->class_name : null,
            'to_class_id' => $this->to_class_id,
            'to_class_name' => $this->relationLoaded('toClass') ? $this->toClass?->class_name : null,
            'promoted_count' => $this->promoted_count,
            'executed_by_name' => $this->executed_by_name ?? ($this->relationLoaded('executedByPerson') ? $this->executedByPerson?->full_name : null),
            'executed_at' => $this->executed_at?->toIso8601String(),
        ];
    }
}
