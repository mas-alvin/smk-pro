<?php

namespace App\Http\Resources;

use App\Models\Major;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Major
 */
class MajorResource extends JsonResource
{
    /**
     * Transform only selected attributes into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $attributes = $this->resource->getAttributes();
        $payload = ['id' => $this->id];

        foreach (['uuid', 'code', 'name', 'field', 'campus_scope', 'head_name', 'accreditation', 'status'] as $field) {
            if (array_key_exists($field, $attributes)) {
                $payload[$field] = $this->{$field};
            }
        }

        if (array_key_exists('spmb_quota', $attributes)) {
            $payload['spmb_quota'] = (int) $this->spmb_quota;
        }

        if (array_key_exists('description', $attributes)) {
            $payload['description'] = $this->description;
        }

        return $payload;
    }
}
