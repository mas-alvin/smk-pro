<?php

namespace App\Http\Resources;

use App\Models\AcademicYear;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin AcademicYear
 */
class AcademicYearResource extends JsonResource
{
    /**
     * Transform the resource into an array containing only selected attributes.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $attributes = $this->resource->getAttributes();
        $payload = ['id' => $this->id];

        if (array_key_exists('uuid', $attributes)) {
            $payload['uuid'] = $this->uuid;
        }
        if (array_key_exists('name', $attributes)) {
            $payload['name'] = $this->name;
        }
        if (array_key_exists('start_date', $attributes)) {
            $payload['start_date'] = $this->start_date?->format('Y-m-d');
        }
        if (array_key_exists('end_date', $attributes)) {
            $payload['end_date'] = $this->end_date?->format('Y-m-d');
        }
        if (array_key_exists('is_active', $attributes)) {
            $payload['is_active'] = (bool) $this->is_active;
        }
        if (array_key_exists('status', $attributes)) {
            $payload['status'] = $this->status;
        }
        if (array_key_exists('notes', $attributes)) {
            $payload['notes'] = $this->notes;
        }

        return $payload;
    }
}
