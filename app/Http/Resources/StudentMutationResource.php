<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudentMutationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $person = $this->relationLoaded('person') ? $this->person : null;
        $fromClass = $this->relationLoaded('fromClass') ? $this->fromClass : null;
        $targetClass = $this->relationLoaded('targetClass') ? $this->targetClass : null;

        return [
            'id' => $this->id,
            'mutation_uuid' => $this->mutation_uuid,
            'person_id' => $this->person_id,
            'full_name' => $person?->full_name,
            'identity_number' => $person?->identity_number,
            'unit_placement' => $person?->unit_placement,
            'mutation_type' => $this->mutation_type,
            'effective_date' => $this->effective_date?->format('Y-m-d'),
            'external_school_name' => $this->external_school_name,
            'from_class_id' => $this->from_class_id,
            'from_class_name' => $fromClass?->class_name,
            'target_class_id' => $this->target_class_id,
            'target_class_name' => $targetClass?->class_name,
            'certificate_number' => $this->certificate_number,
            'verification_status' => $this->verification_status,
            'recorded_by_name' => $this->recorded_by_name,
        ];
    }
}
